import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Sparkles, CupSoda } from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Recipes() {
  const navigate = useNavigate();
  const { currentUser } = useUserStore();
  const [searchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');
  const moodParam = searchParams.get('mood');

  const [searchTerm, setSearchTerm] = useState('');
  const [ingredientFilter, setIngredientFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMood, setSelectedMood] = useState(moodParam || 'all');
  const [selectedFlavor, setSelectedFlavor] = useState('all');
  const [showMakeable, setShowMakeable] = useState(filterParam === 'makeable');
  const [mocktailsOnly, setMocktailsOnly] = useState(false);

  const { data: recipes, isLoading } = useQuery({
    queryKey: ['recipes', currentUser?.id],
    queryFn: () => api.getRecipes(),
    enabled: !!currentUser,
  });

  const { data: makeableRecipes } = useQuery({
    queryKey: ['makeable-recipes', currentUser?.id],
    queryFn: () => api.getMakeableRecipes(currentUser!.id),
    enabled: !!currentUser && showMakeable,
  });

  const { data: moods } = useQuery({
    queryKey: ['moods'],
    queryFn: api.getMoods,
  });

  const { data: flavors } = useQuery({
    queryKey: ['flavors'],
    queryFn: api.getFlavorProfiles,
  });

  const displayRecipes = showMakeable ? makeableRecipes : recipes;

  const filteredRecipes = displayRecipes?.filter((recipe: any) => {
    const matchesSearch =
      recipe.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      recipe.instructions?.toLowerCase().includes(searchTerm.toLowerCase());

    const ingredientTerm = ingredientFilter.trim().toLowerCase();
    const matchesIngredient =
      !ingredientTerm ||
      recipe.ingredients?.some((ri: any) =>
        ri.ingredient?.name?.toLowerCase().includes(ingredientTerm)
      );

    // TheCocktailDB uses "Alcoholic" / "Non alcoholic" / "Optional alcohol"
    const matchesMocktail =
      !mocktailsOnly || (recipe.alcoholic || '').toLowerCase().startsWith('non');

    const matchesCategory =
      selectedCategory === 'all' || recipe.category === selectedCategory;

    const matchesMood =
      selectedMood === 'all' ||
      recipe.moods?.some((m: any) => m.mood.name === selectedMood);

    const matchesFlavor =
      selectedFlavor === 'all' ||
      recipe.flavors?.some((f: any) => f.flavorProfile.name === selectedFlavor);

    return (
      matchesSearch &&
      matchesIngredient &&
      matchesMocktail &&
      matchesCategory &&
      matchesMood &&
      matchesFlavor
    );
  });

  const categories: string[] = Array.from(
    new Set<string>(recipes?.map((r: any) => r.category as string).filter(Boolean) || [])
  );

  if (isLoading) {
    return <div className="text-center py-8">Loading recipes...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Recipes</h2>
        <p className="text-gray-600">
          {showMakeable
            ? 'Recipes you can make with your inventory'
            : 'Browse all available recipes'}
        </p>
      </div>

      {/* Toggles */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-lg">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="makeable"
            checked={showMakeable}
            onChange={(e) => setShowMakeable(e.target.checked)}
            className="w-5 h-5 text-primary-600"
          />
          <label htmlFor="makeable" className="flex items-center space-x-2 cursor-pointer">
            <Sparkles className="text-primary-600" size={20} />
            <span className="font-medium text-gray-700">
              Show only what I can make
            </span>
          </label>
        </div>
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="mocktails"
            checked={mocktailsOnly}
            onChange={(e) => setMocktailsOnly(e.target.checked)}
            className="w-5 h-5 text-primary-600"
          />
          <label htmlFor="mocktails" className="flex items-center space-x-2 cursor-pointer">
            <CupSoda className="text-green-600" size={20} />
            <span className="font-medium text-gray-700">
              Mocktails only (non-alcoholic)
            </span>
          </label>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            placeholder="Search recipes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Base ingredient (vodka, rum...)"
            value={ingredientFilter}
            onChange={(e) => setIngredientFilter(e.target.value)}
            className="input"
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedMood}
            onChange={(e) => setSelectedMood(e.target.value)}
            className="input"
          >
            <option value="all">All Moods</option>
            {moods?.map((mood: any) => (
              <option key={mood.id} value={mood.name}>
                {mood.icon} {mood.name}
              </option>
            ))}
          </select>

          <select
            value={selectedFlavor}
            onChange={(e) => setSelectedFlavor(e.target.value)}
            className="input"
          >
            <option value="all">All Flavors</option>
            {flavors?.map((flavor: any) => (
              <option key={flavor.id} value={flavor.name}>
                {flavor.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Recipes Grid */}
      {filteredRecipes && filteredRecipes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe: any) => (
            <div
              key={recipe.id}
              onClick={() => navigate(`/recipes/${recipe.id}`)}
              className="card cursor-pointer hover:shadow-xl transition-shadow"
            >
              {recipe.imageUrl && (
                <img
                  src={resolveImageUrl(recipe.imageUrl)}
                  alt={recipe.name}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="p-4">
                <h3 className="font-bold text-gray-800 mb-2">{recipe.name}</h3>
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>{recipe.category}</span>
                  <span>{recipe.alcoholic}</span>
                </div>
                {recipe.glass && (
                  <p className="text-sm text-gray-500">Serve in: {recipe.glass}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-1">
                  {recipe.moods?.slice(0, 2).map((m: any) => (
                    <span
                      key={m.mood.id}
                      className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded"
                    >
                      {m.mood.icon} {m.mood.name}
                    </span>
                  ))}
                  {recipe.flavors?.slice(0, 2).map((f: any) => (
                    <span
                      key={f.flavorProfile.id}
                      className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded"
                    >
                      {f.flavorProfile.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-600">
            {showMakeable
              ? 'No recipes match your inventory. Try adding more ingredients!'
              : 'No recipes found'}
          </p>
        </div>
      )}
    </div>
  );
}
