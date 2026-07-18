import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function CustomRecipes() {
  const { currentUser } = useUserStore();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<any>(null);

  const { data: customRecipes, isLoading } = useQuery({
    queryKey: ['custom-recipes', currentUser?.id],
    queryFn: () => api.getCustomRecipes(currentUser!.id),
    enabled: !!currentUser,
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: api.deleteCustomRecipe,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-recipes'] });
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading custom recipes...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Custom Recipes</h2>
          <p className="text-gray-600">Your personal recipe collection</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>New Recipe</span>
        </button>
      </div>

      {/* Recipes Grid */}
      {customRecipes && customRecipes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {customRecipes.map((recipe: any) => (
            <div key={recipe.id} className="card">
              {recipe.imageUrl && (
                <img
                  src={resolveImageUrl(recipe.imageUrl)}
                  alt={recipe.name}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-gray-800 flex-1">{recipe.name}</h3>
                  <button
                    onClick={() => setEditingRecipe(recipe)}
                    className="text-gray-500 hover:text-primary-600 p-1"
                    title="Edit recipe"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Delete this recipe?')) {
                        deleteRecipeMutation.mutate(recipe.id);
                      }
                    }}
                    className="text-red-500 hover:text-red-700 p-1"
                    title="Delete recipe"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                {recipe.category && (
                  <span className="inline-block px-2 py-1 text-xs bg-primary-100 text-primary-700 rounded mb-2">
                    {recipe.category}
                  </span>
                )}

                <div className="mt-3">
                  <h4 className="text-sm font-medium text-gray-700 mb-1">
                    Ingredients:
                  </h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {recipe.ingredients?.slice(0, 3).map((ing: any) => (
                      <li key={ing.id}>
                        • {ing.ingredientName}
                        {ing.measure && ` - ${ing.measure}`}
                      </li>
                    ))}
                    {recipe.ingredients?.length > 3 && (
                      <li className="text-gray-500 italic">
                        +{recipe.ingredients.length - 3} more
                      </li>
                    )}
                  </ul>
                </div>

                {recipe.notes && (
                  <p className="text-sm text-gray-500 italic mt-3">
                    {recipe.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg">
          <Plus size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600 mb-4">No custom recipes yet</p>
          <p className="text-gray-500 mb-6">
            Create your own recipes and save your special creations!
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            Create Your First Recipe
          </button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(showCreateModal || editingRecipe) && (
        <RecipeFormModal
          recipe={editingRecipe}
          onClose={() => {
            setShowCreateModal(false);
            setEditingRecipe(null);
          }}
        />
      )}
    </div>
  );
}

function RecipeFormModal({ recipe, onClose }: { recipe?: any; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(recipe?.name || '');
  const [category, setCategory] = useState(recipe?.category || '');
  const [glass, setGlass] = useState(recipe?.glass || '');
  const [instructions, setInstructions] = useState(recipe?.instructions || '');
  const [notes, setNotes] = useState(recipe?.notes || '');
  const [ingredients, setIngredients] = useState<
    { ingredientName: string; measure: string }[]
  >(
    recipe?.ingredients?.length
      ? recipe.ingredients.map((ing: any) => ({
          ingredientName: ing.ingredientName,
          measure: ing.measure || '',
        }))
      : [{ ingredientName: '', measure: '' }]
  );
  const [imageFile, setImageFile] = useState<File | null>(null);

  const saveRecipeMutation = useMutation({
    mutationFn: async (payload: any) => {
      const saved = recipe
        ? await api.updateCustomRecipe(recipe.id, payload)
        : await api.createCustomRecipe(payload);
      if (imageFile) {
        await api.uploadCustomRecipeImage(saved.id, imageFile);
      }
      return saved;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-recipes'] });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    saveRecipeMutation.mutate({
      name,
      category: category || undefined,
      glass: glass || undefined,
      instructions,
      notes: notes || undefined,
      ingredients: ingredients.filter((ing: any) => ing.ingredientName),
    });
  };

  const addIngredient = () => {
    setIngredients([...ingredients, { ingredientName: '', measure: '' }]);
  };

  const updateIngredient = (index: number, field: string, value: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6 my-8">
        <h3 className="text-xl font-bold mb-4">
          {recipe ? 'Edit Custom Recipe' : 'Create Custom Recipe'}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipe Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              required
              placeholder="My Signature Cocktail"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input"
                placeholder="Cocktail"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Glass
              </label>
              <input
                type="text"
                value={glass}
                onChange={(e) => setGlass(e.target.value)}
                className="input"
                placeholder="Highball glass"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Ingredients *
              </label>
              <button
                type="button"
                onClick={addIngredient}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                + Add Ingredient
              </button>
            </div>
            <div className="space-y-2">
              {ingredients.map((ing, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={ing.ingredientName}
                    onChange={(e) =>
                      updateIngredient(index, 'ingredientName', e.target.value)
                    }
                    className="input flex-1"
                    placeholder="Ingredient name"
                  />
                  <input
                    type="text"
                    value={ing.measure}
                    onChange={(e) =>
                      updateIngredient(index, 'measure', e.target.value)
                    }
                    className="input w-32"
                    placeholder="Amount"
                  />
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(index)}
                      className="text-red-500 hover:text-red-700 p-2"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Instructions *
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="input"
              rows={4}
              required
              placeholder="Step by step instructions..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input"
              rows={2}
              placeholder="Any special notes or variations..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Photo
            </label>
            {recipe?.imageUrl && !imageFile && (
              <img
                src={resolveImageUrl(recipe.imageUrl)}
                alt={recipe.name}
                className="w-full h-32 object-cover rounded-lg mb-2"
              />
            )}
            {imageFile && (
              <img
                src={URL.createObjectURL(imageFile)}
                alt="Preview"
                className="w-full h-32 object-cover rounded-lg mb-2"
              />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-100 file:text-primary-700 hover:file:bg-primary-200"
            />
            <p className="text-xs text-gray-500 mt-1">
              JPEG, PNG, or WebP, up to 5MB. Snap a photo of your creation!
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saveRecipeMutation.isPending}
              className="btn btn-primary flex-1"
            >
              {saveRecipeMutation.isPending
                ? 'Saving...'
                : recipe
                  ? 'Save Changes'
                  : 'Create Recipe'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
