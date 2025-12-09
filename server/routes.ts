import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { randomUUID } from "crypto";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  ObjectStorageService,
  ObjectNotFoundError,
  objectStorageClient,
} from "./objectStorage";
import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.'));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Public objects endpoint
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Objects endpoint for private uploads
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Wardrobe endpoints
  app.get("/api/wardrobe", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getWardrobeItems(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching wardrobe:", error);
      res.status(500).json({ message: "Failed to fetch wardrobe" });
    }
  });

  app.post(
    "/api/wardrobe/upload",
    isAuthenticated,
    upload.array("images", 10),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
          return res.status(400).json({ message: "No files uploaded" });
        }

        const objectStorageService = new ObjectStorageService();
        const createdItems = [];

        for (const file of files) {
          // Upload to object storage
          const objectId = randomUUID();
          const privateDir = objectStorageService.getPrivateObjectDir();
          const objectPath = `${privateDir}/wardrobe/${objectId}`;
          const parts = objectPath.split("/").filter((p) => p);
          const bucketName = parts[0];
          const objectName = parts.slice(1).join("/");

          const bucket = objectStorageClient.bucket(bucketName);
          const blob = bucket.file(objectName);

          await blob.save(file.buffer, {
            contentType: file.mimetype,
          });

          const imageUrl = `/objects/wardrobe/${objectId}`;

          // Analyze image with OpenAI Vision
          let analysis: any = {};
          try {
            const base64Image = file.buffer.toString("base64");
            const response = await openai.chat.completions.create({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "user",
                  content: [
                    {
                      type: "text",
                      text: `Проанализируй этот предмет одежды и предоставь JSON ответ со следующими полями на русском языке:
                      - name: описательное название предмета
                      - category: одна из категорий (Tops, Bottoms, Dresses, Outerwear, Shoes, Accessories, Bags, Jewelry)
                      - subcategory: более конкретный тип (например, футболка, джинсы, кроссовки)
                      - color: основной цвет на русском
                      - colors: массив всех присутствующих цветов на русском
                      - style: один из стилей (Casual, Formal, Sporty, Bohemian, Classic, Minimalist, Streetwear)
                      - season: один из сезонов (Spring, Summer, Fall, Winter, All Seasons)
                      - description: краткое описание предмета на русском

                      Отвечай ТОЛЬКО валидным JSON, без дополнительного текста.`,
                    },
                    {
                      type: "image_url",
                      image_url: {
                        url: `data:${file.mimetype};base64,${base64Image}`,
                      },
                    },
                  ],
                },
              ],
              max_tokens: 500,
            });

            const content = response.choices[0]?.message?.content;
            if (content) {
              try {
                analysis = JSON.parse(content);
                console.log("AI Analysis result:", analysis);
              } catch (parseError) {
                console.error("Failed to parse AI response:", content);
              }
            }
          } catch (aiError) {
            console.error("AI analysis error:", aiError);
            console.error("Error details:", aiError instanceof Error ? aiError.message : aiError);
          }

          // Create wardrobe item
          const item = await storage.createWardrobeItem({
            userId,
            imageUrl,
            name: analysis.name || "New Item",
            category: analysis.category || "Tops",
            subcategory: analysis.subcategory,
            color: analysis.color,
            colors: analysis.colors,
            style: analysis.style,
            season: analysis.season,
            description: analysis.description,
            aiAnalysis: analysis,
          });

          createdItems.push(item);
        }

        res.json(createdItems);
      } catch (error) {
        console.error("Error uploading to wardrobe:", error);
        res.status(500).json({ message: "Failed to upload items" });
      }
    }
  );

  app.patch("/api/wardrobe/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const item = await storage.updateWardrobeItem(id, req.body);
      res.json(item);
    } catch (error) {
      console.error("Error updating wardrobe item:", error);
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  app.delete("/api/wardrobe/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteWardrobeItem(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting wardrobe item:", error);
      res.status(500).json({ message: "Failed to delete item" });
    }
  });

  // Chat endpoints
  app.get("/api/chat/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const messages = await storage.getChatMessages(userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post(
    "/api/upload/chat-image",
    isAuthenticated,
    upload.single("image"),
    async (req: any, res) => {
      try {
        const file = req.file as Express.Multer.File;
        if (!file) {
          return res.status(400).json({ message: "No file uploaded" });
        }

        const objectStorageService = new ObjectStorageService();
        const objectId = randomUUID();
        const privateDir = objectStorageService.getPrivateObjectDir();
        const objectPath = `${privateDir}/chat/${objectId}`;
        const parts = objectPath.split("/").filter((p) => p);
        const bucketName = parts[0];
        const objectName = parts.slice(1).join("/");

        const bucket = objectStorageClient.bucket(bucketName);
        const blob = bucket.file(objectName);

        await blob.save(file.buffer, {
          contentType: file.mimetype,
        });

        const imageUrl = `/objects/chat/${objectId}`;
        res.json({ imageUrl });
      } catch (error) {
        console.error("Error uploading chat image:", error);
        res.status(500).json({ message: "Failed to upload image" });
      }
    }
  );

  app.post("/api/chat/send", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { content, imageUrl } = req.body;

      console.log("Chat request received:", { userId, content, imageUrl });

      // Save user message
      await storage.createChatMessage({
        userId,
        role: "user",
        content,
        imageUrl,
      });

      // Get wardrobe items for context
      const wardrobeItems = await storage.getWardrobeItems(userId);
      console.log(`User has ${wardrobeItems.length} wardrobe items`);

      // Generate AI response
      const messages: any[] = [
        {
          role: "system",
          content: `Ты StyleAI - дружелюбный и знающий персональный стилист. Ты помогаешь пользователям с:
- Рекомендациями по образам и стилю
- Сочетанием цветов
- Созданием капсульных гардеробов
- Анализом гардероба и предложениями по улучшению
- Модными советами для разных случаев

У пользователя ${wardrobeItems.length} предметов в гардеробе. Вот краткий обзор:
${wardrobeItems
  .slice(0, 20)
  .map((item) => `- ${item.name || item.category}: ${item.color} ${item.style}`)
  .join("\n")}

Будь полезным, ободряющим и давай конкретные практические советы. Отвечай на русском языке в разговорном, но информативном стиле.`,
        },
      ];

      // Add user message with proper formatting
      if (imageUrl) {
        messages.push({
          role: "user",
          content: [
            { type: "text", text: content },
            { type: "text", text: "[Пользователь загрузил изображение для анализа]" }
          ]
        });
      } else {
        messages.push({
          role: "user",
          content: content
        });
      }

      console.log("Calling OpenAI API...");
      console.log("Messages being sent:", JSON.stringify(messages, null, 2));

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        max_completion_tokens: 1000,
      });

      console.log("OpenAI response received:", JSON.stringify(response, null, 2));
      const aiContent =
        response.choices[0]?.message?.content ||
        "Извините, не удалось сгенерировать ответ. Попробуйте еще раз.";

      console.log("AI content:", aiContent);

      // Save AI response
      const aiMessage = await storage.createChatMessage({
        userId,
        role: "assistant",
        content: aiContent,
      });

      console.log("Chat message saved successfully");
      res.json(aiMessage);
    } catch (error) {
      console.error("Error in chat - Full error:", error);
      console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({
        message: "Не удалось обработать сообщение",
        error: errorMessage
      });
    }
  });

  // Outfit endpoints
  app.get("/api/outfits", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const outfits = await storage.getOutfits(userId);
      res.json(outfits);
    } catch (error) {
      console.error("Error fetching outfits:", error);
      res.status(500).json({ message: "Failed to fetch outfits" });
    }
  });

  app.post("/api/outfits/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { occasion, season } = req.body;

      const wardrobeItems = await storage.getWardrobeItems(userId);

      if (wardrobeItems.length < 2) {
        return res.status(400).json({
          message: "You need at least 2 items in your wardrobe to generate an outfit",
        });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a fashion stylist. Given a list of wardrobe items, select 3-5 items that would make a great outfit for the specified occasion and season. Return a JSON object with:
            - name: creative name for the outfit
            - itemIds: array of item IDs that form the outfit
            - aiRecommendation: brief explanation of why these items work together`,
          },
          {
            role: "user",
            content: `Create an outfit for: ${occasion} in ${season}

Available items:
${wardrobeItems
  .map(
    (item) =>
      `ID: ${item.id}, Name: ${item.name || item.category}, Category: ${item.category}, Color: ${item.color}, Style: ${item.style}`
  )
  .join("\n")}

Respond ONLY with valid JSON.`,
          },
        ],
        max_completion_tokens: 500,
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "Failed to generate outfit" });
      }

      const result = JSON.parse(content);

      // Validate item IDs exist
      const validItemIds = result.itemIds.filter((id: string) =>
        wardrobeItems.some((item) => item.id === id)
      );

      if (validItemIds.length < 2) {
        // Fallback: pick random items
        const shuffled = [...wardrobeItems].sort(() => 0.5 - Math.random());
        result.itemIds = shuffled.slice(0, Math.min(4, shuffled.length)).map((i) => i.id);
      }

      const outfit = await storage.createOutfit({
        userId,
        name: result.name || `${occasion} Look`,
        occasion,
        season,
        itemIds: result.itemIds || validItemIds,
        aiRecommendation: result.aiRecommendation,
      });

      res.json(outfit);
    } catch (error) {
      console.error("Error generating outfit:", error);
      res.status(500).json({ message: "Failed to generate outfit" });
    }
  });

  app.patch("/api/outfits/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const outfit = await storage.updateOutfit(id, req.body);
      res.json(outfit);
    } catch (error) {
      console.error("Error updating outfit:", error);
      res.status(500).json({ message: "Failed to update outfit" });
    }
  });

  app.delete("/api/outfits/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteOutfit(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting outfit:", error);
      res.status(500).json({ message: "Failed to delete outfit" });
    }
  });

  // Stop-Purchase endpoint
  app.post(
    "/api/stop-purchase/analyze",
    isAuthenticated,
    upload.single("image"),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const file = req.file as Express.Multer.File;

        if (!file) {
          return res.status(400).json({ message: "No image uploaded" });
        }

        const wardrobeItems = await storage.getWardrobeItems(userId);

        if (wardrobeItems.length === 0) {
          return res.json({
            shouldBuy: true,
            similarItems: [],
            reasoning: "Your wardrobe is empty, so this would be a great first addition!",
            stylingTips: ["Start building your basic wardrobe with versatile pieces"],
          });
        }

        const base64Image = file.buffer.toString("base64");

        const response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this clothing item the user wants to buy. Compare it with their existing wardrobe and provide advice.

Existing wardrobe items:
${wardrobeItems
  .map(
    (item) =>
      `ID: ${item.id}, Name: ${item.name || item.category}, Category: ${item.category}, Color: ${item.color}, Style: ${item.style}`
  )
  .join("\n")}

Respond with a JSON object containing:
- shouldBuy: boolean (true if this is a good purchase, false if they have similar items)
- similarItemIds: array of IDs of similar items they already own
- similarity: number 0-1 for each similar item
- reasoning: explanation of your recommendation
- stylingTips: array of 2-3 styling tips for existing similar items or how to style the new item

Consider color, style, category, and versatility when comparing.`,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${file.mimetype};base64,${base64Image}`,
                  },
                },
              ],
            },
          ],
          max_completion_tokens: 800,
          response_format: { type: "json_object" },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          return res.status(500).json({ message: "Failed to analyze image" });
        }

        const result = JSON.parse(content);

        // Map similar items with full data
        const similarItems =
          result.similarItemIds?.map((id: string, index: number) => {
            const item = wardrobeItems.find((w) => w.id === id);
            return item
              ? {
                  item,
                  similarity: result.similarity?.[index] || 0.7,
                }
              : null;
          }).filter(Boolean) || [];

        res.json({
          shouldBuy: result.shouldBuy ?? true,
          similarItems,
          reasoning: result.reasoning || "Analysis complete.",
          stylingTips: result.stylingTips || [],
        });
      } catch (error) {
        console.error("Error analyzing image:", error);
        res.status(500).json({ message: "Failed to analyze image" });
      }
    }
  );

  // Capsule endpoints
  app.get("/api/capsules", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const capsules = await storage.getCapsules(userId);
      res.json(capsules);
    } catch (error) {
      console.error("Error fetching capsules:", error);
      res.status(500).json({ message: "Failed to fetch capsules" });
    }
  });

  app.post("/api/capsules/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { name, style, season, celebrityId } = req.body;

      const wardrobeItems = await storage.getWardrobeItems(userId);

      if (wardrobeItems.length < 10) {
        return res.status(400).json({
          message: "Вам нужно как минимум 10 предметов для создания капсульного гардероба",
        });
      }

      let systemPrompt = `You are a capsule wardrobe expert. Select 20-30 items that work together perfectly for the specified style and season. Consider color coordination, versatility, and mix-and-match potential.`;
      let userPrompt = `Create a ${style} capsule wardrobe for ${season}.`;

      // If celebrity-based, get their style info
      if (celebrityId) {
        const celebrity = await storage.getCelebrity(celebrityId);
        if (celebrity) {
          systemPrompt = `You are a capsule wardrobe expert. Create a capsule wardrobe inspired by ${celebrity.name}'s signature style. Use their style keywords, color palette, and signature pieces as guidance.`;
          userPrompt = `Create a capsule wardrobe inspired by ${celebrity.name}.

Celebrity Style Profile:
- Style Keywords: ${celebrity.styleKeywords?.join(", ") || "N/A"}
- Signature Pieces: ${celebrity.signaturePieces?.join(", ") || "N/A"}
- Color Palette: ${celebrity.colorPalette?.join(", ") || "N/A"}
- Description: ${celebrity.description || "N/A"}

Season: ${season}`;
        }
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: `${userPrompt}

Available items:
${wardrobeItems
  .map(
    (item) =>
      `ID: ${item.id}, Name: ${item.name || item.category}, Category: ${item.category}, Color: ${item.color}, Style: ${item.style}, Season: ${item.season}`
  )
  .join("\n")}

Select 20-30 items and respond with JSON:
- itemIds: array of selected item IDs
- aiReasoning: explanation of why these items work together, including color palette and versatility notes`,
          },
        ],
        max_completion_tokens: 1000,
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "Не удалось сгенерировать капсулу" });
      }

      const result = JSON.parse(content);

      // Validate item IDs
      const validItemIds = (result.itemIds || []).filter((id: string) =>
        wardrobeItems.some((item) => item.id === id)
      );

      // Ensure we have at least some items
      if (validItemIds.length < 10) {
        const shuffled = [...wardrobeItems].sort(() => 0.5 - Math.random());
        result.itemIds = shuffled.slice(0, Math.min(25, shuffled.length)).map((i) => i.id);
      }

      const capsule = await storage.createCapsule({
        userId,
        name,
        style,
        season,
        itemIds: result.itemIds || validItemIds,
        aiReasoning: result.aiReasoning,
      });

      res.json(capsule);
    } catch (error) {
      console.error("Error generating capsule:", error);
      res.status(500).json({ message: "Не удалось сгенерировать капсулу" });
    }
  });

  app.delete("/api/capsules/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCapsule(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting capsule:", error);
      res.status(500).json({ message: "Failed to delete capsule" });
    }
  });

  // Celebrity endpoints
  app.get("/api/celebrities", isAuthenticated, async (req: any, res) => {
    try {
      const celebrities = await storage.getCelebrities();
      res.json(celebrities);
    } catch (error) {
      console.error("Error fetching celebrities:", error);
      res.status(500).json({ message: "Failed to fetch celebrities" });
    }
  });

  app.post("/api/celebrities/analyze", isAuthenticated, async (req: any, res) => {
    try {
      const { name } = req.body;

      if (!name) {
        return res.status(400).json({ message: "Celebrity name required" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `Ты эксперт по моде, который анализирует стиль знаменитостей. Предоставь детальный анализ стиля в формате JSON. Все текстовые поля должны быть на русском языке.`,
          },
          {
            role: "user",
            content: `Проанализируй модный стиль ${name}. Предоставь:
- styleKeywords: массив из 5-7 ключевых слов стиля (на русском)
- signaturePieces: массив из 4-6 предметов одежды, которыми известен этот человек (на русском)
- colorPalette: массив из 4-6 hex-кодов цветов, представляющих их стиль
- description: анализ их модных выборов в 2-3 абзацах (на русском)

Отвечай только валидным JSON.`,
          },
        ],
        max_completion_tokens: 800,
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "Failed to analyze celebrity" });
      }

      const result = JSON.parse(content);

      // Fetch real celebrity photo from Unsplash
      let imageUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&size=400&background=random`;

      try {
        // Try multiple search queries for better results
        const queries = [
          `${name} celebrity portrait`,
          `${name} fashion`,
          `${name} celebrity`
        ];

        for (const query of queries) {
          const unsplashResponse = await fetch(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=3&orientation=portrait`,
            {
              headers: {
                'Authorization': 'Client-ID 5K3bBmSeVFfAd3y5M9FUW1F7bQOFMKkLGPU'
              }
            }
          );

          if (unsplashResponse.ok) {
            const unsplashData = await unsplashResponse.json();
            console.log(`Unsplash response for "${query}":`, JSON.stringify(unsplashData, null, 2));

            if (unsplashData.results && unsplashData.results.length > 0) {
              // Use the first result with good quality
              imageUrl = unsplashData.results[0].urls.regular;
              console.log(`✓ Found Unsplash image for ${name}:`, imageUrl);
              break;
            }
          } else {
            console.log(`Unsplash API error for "${query}":`, unsplashResponse.status, unsplashResponse.statusText);
          }
        }

        if (imageUrl.includes('ui-avatars.com')) {
          console.log(`⚠ No Unsplash images found for ${name}, using placeholder`);
        }
      } catch (unsplashError) {
        console.error("Error fetching from Unsplash:", unsplashError);
        // Continue with placeholder image
      }

      console.log("Creating celebrity with data:", {
        name,
        imageUrl,
        styleKeywords: result.styleKeywords || [],
        signaturePieces: result.signaturePieces || [],
        colorPalette: result.colorPalette || [],
        description: result.description || "",
      });

      const celebrity = await storage.createCelebrity({
        name,
        imageUrl,
        styleKeywords: result.styleKeywords || [],
        signaturePieces: result.signaturePieces || [],
        colorPalette: result.colorPalette || [],
        description: result.description || "",
      });

      res.json(celebrity);
    } catch (error) {
      console.error("Error analyzing celebrity - Full error:", error);
      console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const errorDetails = error instanceof Error ? error.stack : JSON.stringify(error);
      res.status(500).json({
        message: "Failed to analyze celebrity",
        error: errorMessage,
        details: errorDetails
      });
    }
  });

  // Shopping list endpoints
  app.get("/api/shopping", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getShoppingListItems(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching shopping list:", error);
      res.status(500).json({ message: "Failed to fetch shopping list" });
    }
  });

  app.post("/api/shopping", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { name, category, description } = req.body;

      const item = await storage.createShoppingListItem({
        userId,
        name,
        category,
        description,
      });

      res.json(item);
    } catch (error) {
      console.error("Error adding to shopping list:", error);
      res.status(500).json({ message: "Failed to add item" });
    }
  });

  app.post("/api/shopping/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wardrobeItems = await storage.getWardrobeItems(userId);

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `Ты модный стилист. Проанализируй гардероб пользователя и предложи 3-5 предметов, которые стоит купить для дополнения коллекции. Учитывай пробелы в гардеробе, отсутствующие базовые вещи и предметы, которые увеличат разнообразие образов. Отвечай на русском языке.`,
          },
          {
            role: "user",
            content: `Текущий гардероб:
${wardrobeItems
  .map(
    (item) =>
      `- ${item.name || item.category}: ${item.color} ${item.style} (${item.category})`
  )
  .join("\n")}

Предложи предметы для покупки. Ответь в формате JSON:
- suggestions: массив объектов с полями { name, category, description } на русском языке`,
          },
        ],
        max_completion_tokens: 600,
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "Failed to generate suggestions" });
      }

      const result = JSON.parse(content);
      const suggestions = result.suggestions || [];

      // Add suggestions to shopping list
      for (const suggestion of suggestions) {
        await storage.createShoppingListItem({
          userId,
          name: suggestion.name,
          category: suggestion.category,
          description: suggestion.description,
        });
      }

      const updatedList = await storage.getShoppingListItems(userId);
      res.json(updatedList);
    } catch (error) {
      console.error("Error generating suggestions:", error);
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  app.patch("/api/shopping/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const item = await storage.updateShoppingListItem(id, req.body);
      res.json(item);
    } catch (error) {
      console.error("Error updating shopping item:", error);
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  app.delete("/api/shopping/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteShoppingListItem(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting shopping item:", error);
      res.status(500).json({ message: "Failed to delete item" });
    }
  });

  return httpServer;
}