import {
  users,
  wardrobeItems,
  outfits,
  capsules,
  chatMessages,
  celebrities,
  shoppingListItems,
  type User,
  type UpsertUser,
  type WardrobeItem,
  type InsertWardrobeItem,
  type Outfit,
  type InsertOutfit,
  type Capsule,
  type InsertCapsule,
  type ChatMessage,
  type InsertChatMessage,
  type Celebrity,
  type InsertCelebrity,
  type ShoppingListItem,
  type InsertShoppingListItem,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Wardrobe operations
  getWardrobeItems(userId: string): Promise<WardrobeItem[]>;
  getWardrobeItem(id: string): Promise<WardrobeItem | undefined>;
  createWardrobeItem(item: InsertWardrobeItem): Promise<WardrobeItem>;
  updateWardrobeItem(id: string, item: Partial<InsertWardrobeItem>): Promise<WardrobeItem | undefined>;
  deleteWardrobeItem(id: string): Promise<boolean>;

  // Outfit operations
  getOutfits(userId: string): Promise<Outfit[]>;
  getOutfit(id: string): Promise<Outfit | undefined>;
  createOutfit(outfit: InsertOutfit): Promise<Outfit>;
  updateOutfit(id: string, outfit: Partial<InsertOutfit>): Promise<Outfit | undefined>;
  deleteOutfit(id: string): Promise<boolean>;

  // Capsule operations
  getCapsules(userId: string): Promise<Capsule[]>;
  getCapsule(id: string): Promise<Capsule | undefined>;
  createCapsule(capsule: InsertCapsule): Promise<Capsule>;
  deleteCapsule(id: string): Promise<boolean>;

  // Chat operations
  getChatMessages(userId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;

  // Celebrity operations
  getCelebrities(): Promise<Celebrity[]>;
  getCelebrity(id: string): Promise<Celebrity | undefined>;
  createCelebrity(celebrity: InsertCelebrity): Promise<Celebrity>;

  // Shopping list operations
  getShoppingListItems(userId: string): Promise<ShoppingListItem[]>;
  createShoppingListItem(item: InsertShoppingListItem): Promise<ShoppingListItem>;
  updateShoppingListItem(id: string, item: Partial<InsertShoppingListItem>): Promise<ShoppingListItem | undefined>;
  deleteShoppingListItem(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Wardrobe operations
  async getWardrobeItems(userId: string): Promise<WardrobeItem[]> {
    return await db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.userId, userId))
      .orderBy(desc(wardrobeItems.createdAt));
  }

  async getWardrobeItem(id: string): Promise<WardrobeItem | undefined> {
    const [item] = await db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.id, id));
    return item;
  }

  async createWardrobeItem(item: InsertWardrobeItem): Promise<WardrobeItem> {
    const [created] = await db.insert(wardrobeItems).values(item).returning();
    return created;
  }

  async updateWardrobeItem(
    id: string,
    item: Partial<InsertWardrobeItem>
  ): Promise<WardrobeItem | undefined> {
    const [updated] = await db
      .update(wardrobeItems)
      .set(item)
      .where(eq(wardrobeItems.id, id))
      .returning();
    return updated;
  }

  async deleteWardrobeItem(id: string): Promise<boolean> {
    const result = await db
      .delete(wardrobeItems)
      .where(eq(wardrobeItems.id, id))
      .returning();
    return result.length > 0;
  }

  // Outfit operations
  async getOutfits(userId: string): Promise<Outfit[]> {
    return await db
      .select()
      .from(outfits)
      .where(eq(outfits.userId, userId))
      .orderBy(desc(outfits.createdAt));
  }

  async getOutfit(id: string): Promise<Outfit | undefined> {
    const [outfit] = await db.select().from(outfits).where(eq(outfits.id, id));
    return outfit;
  }

  async createOutfit(outfit: InsertOutfit): Promise<Outfit> {
    const [created] = await db.insert(outfits).values(outfit).returning();
    return created;
  }

  async updateOutfit(
    id: string,
    outfit: Partial<InsertOutfit>
  ): Promise<Outfit | undefined> {
    const [updated] = await db
      .update(outfits)
      .set(outfit)
      .where(eq(outfits.id, id))
      .returning();
    return updated;
  }

  async deleteOutfit(id: string): Promise<boolean> {
    const result = await db.delete(outfits).where(eq(outfits.id, id)).returning();
    return result.length > 0;
  }

  // Capsule operations
  async getCapsules(userId: string): Promise<Capsule[]> {
    return await db
      .select()
      .from(capsules)
      .where(eq(capsules.userId, userId))
      .orderBy(desc(capsules.createdAt));
  }

  async getCapsule(id: string): Promise<Capsule | undefined> {
    const [capsule] = await db
      .select()
      .from(capsules)
      .where(eq(capsules.id, id));
    return capsule;
  }

  async createCapsule(capsule: InsertCapsule): Promise<Capsule> {
    const [created] = await db.insert(capsules).values(capsule).returning();
    return created;
  }

  async deleteCapsule(id: string): Promise<boolean> {
    const result = await db
      .delete(capsules)
      .where(eq(capsules.id, id))
      .returning();
    return result.length > 0;
  }

  // Chat operations
  async getChatMessages(userId: string): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(chatMessages.createdAt);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values(message).returning();
    return created;
  }

  // Celebrity operations
  async getCelebrities(): Promise<Celebrity[]> {
    return await db.select().from(celebrities).orderBy(celebrities.name);
  }

  async getCelebrity(id: string): Promise<Celebrity | undefined> {
    const [celebrity] = await db
      .select()
      .from(celebrities)
      .where(eq(celebrities.id, id));
    return celebrity;
  }

  async createCelebrity(celebrity: InsertCelebrity): Promise<Celebrity> {
    try {
      console.log("Inserting celebrity into database:", celebrity);
      const [created] = await db.insert(celebrities).values(celebrity).returning();
      console.log("Celebrity created successfully:", created);
      return created;
    } catch (error) {
      console.error("Database error in createCelebrity:", error);
      throw error;
    }
  }

  // Shopping list operations
  async getShoppingListItems(userId: string): Promise<ShoppingListItem[]> {
    return await db
      .select()
      .from(shoppingListItems)
      .where(eq(shoppingListItems.userId, userId))
      .orderBy(desc(shoppingListItems.createdAt));
  }

  async createShoppingListItem(
    item: InsertShoppingListItem
  ): Promise<ShoppingListItem> {
    const [created] = await db
      .insert(shoppingListItems)
      .values(item)
      .returning();
    return created;
  }

  async updateShoppingListItem(
    id: string,
    item: Partial<InsertShoppingListItem>
  ): Promise<ShoppingListItem | undefined> {
    const [updated] = await db
      .update(shoppingListItems)
      .set(item)
      .where(eq(shoppingListItems.id, id))
      .returning();
    return updated;
  }

  async deleteShoppingListItem(id: string): Promise<boolean> {
    const result = await db
      .delete(shoppingListItems)
      .where(eq(shoppingListItems.id, id))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();