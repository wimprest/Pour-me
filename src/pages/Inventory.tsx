import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Inventory() {
  const { currentUser } = useUserStore();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('all');

  const { data: inventory, isLoading } = useQuery({
    queryKey: ['inventory', currentUser?.id],
    queryFn: () => api.getInventory(currentUser!.id),
    enabled: !!currentUser,
  });

  const { data: allIngredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: () => api.getIngredients(),
  });

  const addToInventoryMutation = useMutation({
    mutationFn: api.addToInventory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setShowAddModal(false);
    },
  });

  const removeFromInventoryMutation = useMutation({
    mutationFn: api.removeFromInventory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });

  const filteredInventory = inventory?.filter((item: any) => {
    const matchesSearch = item.ingredient.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase()) ||
      item.brand?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || item.ingredient.type === selectedType;
    return matchesSearch && matchesType;
  });

  const ingredientTypes: string[] = Array.from(
    new Set<string>(inventory?.map((item: any) => item.ingredient.type as string) || [])
  );

  if (isLoading) {
    return <div className="text-center py-8">Loading inventory...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">My Bar Inventory</h2>
          <p className="text-gray-600">Manage what you have on hand</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Add Item</span>
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search your inventory..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="input md:w-48"
        >
          <option value="all">All Types</option>
          {ingredientTypes.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Inventory List */}
      {filteredInventory && filteredInventory.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInventory.map((item: any) => (
            <div key={item.id} className="card p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800">{item.ingredient.name}</h3>
                  {item.brand && (
                    <p className="text-sm text-gray-600">Brand: {item.brand}</p>
                  )}
                  <span className="inline-block mt-2 px-2 py-1 text-xs bg-primary-100 text-primary-700 rounded">
                    {item.ingredient.type}
                  </span>
                </div>
                <button
                  onClick={() => removeFromInventoryMutation.mutate(item.id)}
                  className="text-red-500 hover:text-red-700 p-2"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {item.quantity && (
                <p className="text-sm text-gray-600 mt-2">
                  Quantity: {item.quantity} {item.unit}
                </p>
              )}
              {item.notes && (
                <p className="text-sm text-gray-500 mt-2 italic">{item.notes}</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-600 mb-4">
            {searchTerm || selectedType !== 'all'
              ? 'No items match your search'
              : 'Your inventory is empty'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary"
          >
            Add Your First Item
          </button>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <AddInventoryModal
          allIngredients={allIngredients}
          onClose={() => setShowAddModal(false)}
          onAdd={(data: any) => addToInventoryMutation.mutate({
            ...data,
            userId: currentUser!.id,
          })}
        />
      )}
    </div>
  );
}

function AddInventoryModal({ allIngredients, onClose, onAdd }: any) {
  const [selectedIngredient, setSelectedIngredient] = useState('');
  const [brand, setBrand] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('ml');
  const [notes, setNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredIngredients = allIngredients?.filter((ing: any) =>
    ing.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIngredient) return;

    onAdd({
      ingredientId: selectedIngredient,
      brand: brand || undefined,
      quantity: quantity ? parseFloat(quantity) : undefined,
      unit: unit || undefined,
      notes: notes || undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h3 className="text-xl font-bold mb-4">Add to Inventory</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Ingredient
            </label>
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input mb-2"
            />
            <select
              value={selectedIngredient}
              onChange={(e) => setSelectedIngredient(e.target.value)}
              className="input"
              required
              size={5}
            >
              <option value="">Select an ingredient</option>
              {filteredIngredients?.map((ing: any) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} ({ing.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Brand (optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Skyy, Kahlua"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="input"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantity (optional)
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="750"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input"
              />
            </div>
            <div className="w-24">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="input"
              >
                <option value="ml">ml</option>
                <option value="oz">oz</option>
                <option value="bottle">bottle</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (optional)
            </label>
            <textarea
              placeholder="Any notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input"
              rows={2}
            />
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1">
              Add to Inventory
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
