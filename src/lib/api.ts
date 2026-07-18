import axios from 'axios';

// Same-origin by default: in dev the Vite proxy forwards /api and /images to
// the Express server; in production Express serves the frontend itself.
// Set VITE_API_URL only when the API lives on a different origin (e.g. Electron).
const API_URL = import.meta.env.VITE_API_URL || '/api';
const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

/**
 * Locally-imported images are stored as relative paths (/images/drinks/x.jpg)
 * served by the Express server. Resolve them against the API origin so they
 * work in dev, production web, and Electron (file://) alike. Remote URLs
 * (the pre-import fallback) pass through untouched.
 */
export function resolveImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.startsWith('/') ? `${API_ORIGIN}${url}` : url;
}

const client = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// User APIs
export const api = {
  // Auth
  getAuthStatus: async () => {
    const { data } = await client.get('/auth/status');
    return data as { needsSetup: boolean };
  },

  setup: async (credentials: { username: string; password: string }) => {
    const { data } = await client.post('/auth/setup', credentials);
    return data;
  },

  login: async (credentials: { username: string; password: string }) => {
    const { data } = await client.post('/auth/login', credentials);
    return data;
  },

  logout: async () => {
    const { data } = await client.post('/auth/logout');
    return data;
  },

  me: async () => {
    const { data } = await client.get('/auth/me');
    return data;
  },

  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    const { data } = await client.put('/auth/password', payload);
    return data;
  },

  // Users (admin)
  getUsers: async () => {
    const { data } = await client.get('/users');
    return data;
  },

  getUser: async (id: string) => {
    const { data } = await client.get(`/users/${id}`);
    return data;
  },

  createUser: async (userData: {
    username: string;
    password: string;
    email?: string;
    isAdmin?: boolean;
  }) => {
    const { data } = await client.post('/users', userData);
    return data;
  },

  deleteUser: async (id: string) => {
    const { data } = await client.delete(`/users/${id}`);
    return data;
  },

  // Ingredients
  getIngredients: async (params?: { type?: string; category?: string; search?: string }) => {
    const { data } = await client.get('/ingredients', { params });
    return data;
  },

  createIngredient: async (ingredientData: any) => {
    const { data } = await client.post('/ingredients', ingredientData);
    return data;
  },

  // Inventory
  getInventory: async (userId: string) => {
    const { data } = await client.get(`/inventory/user/${userId}`);
    return data;
  },

  addToInventory: async (inventoryData: any) => {
    const { data } = await client.post('/inventory', inventoryData);
    return data;
  },

  updateInventoryItem: async (id: string, updates: any) => {
    const { data } = await client.put(`/inventory/${id}`, updates);
    return data;
  },

  removeFromInventory: async (id: string) => {
    const { data } = await client.delete(`/inventory/${id}`);
    return data;
  },

  // Recipes
  getRecipes: async (params?: any) => {
    const { data } = await client.get('/recipes', { params });
    return data;
  },

  getRecipe: async (id: string) => {
    const { data } = await client.get(`/recipes/${id}`);
    return data;
  },

  getMakeableRecipes: async (userId: string) => {
    const { data } = await client.get(`/recipes/makeable/${userId}`);
    return data;
  },

  getRandomRecipe: async () => {
    const { data } = await client.get('/recipes/random');
    return data;
  },

  // Favorites
  getFavorites: async (userId: string) => {
    const { data } = await client.get(`/favorites/user/${userId}`);
    return data;
  },

  addFavorite: async (favoriteData: { recipeId: string; notes?: string }) => {
    const { data } = await client.post('/favorites', favoriteData);
    return data;
  },

  updateFavorite: async (id: string, notes: string) => {
    const { data } = await client.put(`/favorites/${id}`, { notes });
    return data;
  },

  removeFavorite: async (userId: string, recipeId: string) => {
    const { data } = await client.delete(`/favorites/user/${userId}/recipe/${recipeId}`);
    return data;
  },

  // Custom Recipes
  getCustomRecipes: async (userId: string) => {
    const { data } = await client.get(`/custom-recipes/user/${userId}`);
    return data;
  },

  getCustomRecipe: async (id: string) => {
    const { data } = await client.get(`/custom-recipes/${id}`);
    return data;
  },

  createCustomRecipe: async (recipeData: any) => {
    const { data } = await client.post('/custom-recipes', recipeData);
    return data;
  },

  updateCustomRecipe: async (id: string, updates: any) => {
    const { data } = await client.put(`/custom-recipes/${id}`, updates);
    return data;
  },

  deleteCustomRecipe: async (id: string) => {
    const { data } = await client.delete(`/custom-recipes/${id}`);
    return data;
  },

  uploadCustomRecipeImage: async (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    const { data } = await client.post(`/custom-recipes/${id}/image`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Moods
  getMoods: async () => {
    const { data } = await client.get('/moods');
    return data;
  },

  createMood: async (moodData: { name: string; description?: string; icon?: string }) => {
    const { data } = await client.post('/moods', moodData);
    return data;
  },

  // Flavor Profiles
  getFlavorProfiles: async () => {
    const { data } = await client.get('/flavors');
    return data;
  },

  createFlavorProfile: async (flavorData: { name: string; description?: string }) => {
    const { data } = await client.post('/flavors', flavorData);
    return data;
  },

  // CocktailDB - One-time import only
  // After import, all data is served from local database
  importFromCocktailDB: async () => {
    const { data } = await client.post('/cocktaildb/import');
    return data;
  },
};

export default client;
