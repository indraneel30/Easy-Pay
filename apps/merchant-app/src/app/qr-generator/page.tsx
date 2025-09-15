"use client";
import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  price: number;
  description?: string;
  category?: string;
  imageUrl?: string;
  qrCode: string;
}

export default function QRGeneratorPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [newProduct, setNewProduct] = useState({
    name: "",
    price: 0,
    description: "",
    category: "",
    imageUrl: "",
    stock: 0,
    minStock: 0,
    maxStock: 0,
    trackStock: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploading, setUploading] = useState(false);

  // Get categories based on business type
  const getCategoriesForBusinessType = (businessType: string) => {
    switch (businessType?.toLowerCase()) {
      case 'restaurant':
        return [
          'Pizza',
          'Italian',
          'Indian',
          'Chinese',
          'Mexican',
          'Thai',
          'Fast Food',
          'Desserts',
          'Beverages',
          'Appetizers',
          'Main Course',
          'Salads',
          'Soups',
          'Burgers',
          'Sandwiches',
          'Pasta',
          'Seafood',
          'Vegetarian',
          'Vegan'
        ];
      case 'retail':
        return [
          'Electronics',
          'Clothing',
          'Books',
          'Home & Garden',
          'Sports',
          'Beauty',
          'Toys',
          'Automotive',
          'Health',
          'Jewelry',
          'Shoes',
          'Accessories'
        ];
      case 'service':
        return [
          'Consulting',
          'Repair',
          'Cleaning',
          'Beauty & Wellness',
          'Education',
          'Transportation',
          'Healthcare',
          'Legal',
          'Photography',
          'Design',
          'Marketing'
        ];
      default:
        return [
          'General',
          'Miscellaneous'
        ];
    }
  };

  useEffect(() => {
    if (status === "loading") return;
    if (!session || !session.user || !(session.user as any).businessName) {
      router.push("/login");
      return;
    }
    fetchProducts();
  }, [session, status, router]);

  const fetchProducts = async () => {
    if (!session?.user) return;
    const phone = (session.user as any).phone;
    
    try {
      const res = await fetch(`/api/merchant/products?phone=${phone}`);
      const data = await res.json();
      if (res.ok) setProducts(data.products || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;
    
    setLoading(true);
    setError("");
    setSuccess("");
    
    const phone = (session.user as any).phone;
    
    // Use the category as typed by the user
    const finalCategory = newProduct.category;
    
    try {
      const res = await fetch("/api/merchant/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newProduct, category: finalCategory, phone }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setSuccess("Product created successfully!");
        setNewProduct({ name: "", price: 0, description: "", category: "", imageUrl: "", stock: 0, minStock: 0, maxStock: 0, trackStock: false });
        fetchProducts();
      } else {
        setError(data.error || "Failed to create product");
      }
    } catch (error) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    
    try {
      const res = await fetch(`/api/merchant/products/${productId}`, {
        method: "DELETE",
      });
      
      if (res.ok) {
        setSuccess("Product deleted successfully!");
        fetchProducts();
      } else {
        setError("Failed to delete product");
      }
    } catch (error) {
      setError("Network error occurred");
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/merchant/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (res.ok) {
        setNewProduct({ ...newProduct, imageUrl: data.imageUrl });
        setSuccess("Image uploaded successfully!");
      } else {
        setError(data.error || "Upload failed");
      }
    } catch (error) {
      setError("Upload failed");
    }
    
    setUploading(false);
  };

  if (status === "loading") return <div>Loading...</div>;
  if (!session || !session.user || !(session.user as any).businessName) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">QR Code Generator</h1>
            <Link href="/dashboard" className="text-blue-600 hover:text-blue-800">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Create New Product */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Product</h2>
            
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g., Margherita Pizza"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Type category (e.g., Pizza, Italian, Burgers...)"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    list="category-suggestions"
                  />
                  <datalist id="category-suggestions">
                    {getCategoriesForBusinessType((session?.user as any)?.businessType || "").map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </div>
                <div className="mt-1 text-xs text-gray-500">
                  Suggestions: {getCategoriesForBusinessType((session?.user as any)?.businessType || "").slice(0, 5).join(", ")}
                  {getCategoriesForBusinessType((session?.user as any)?.businessType || "").length > 5 && "..."}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Image
                </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {newProduct.imageUrl && (
                    <div className="mt-2">
                      <img 
                        src={newProduct.imageUrl} 
                        alt="Product preview" 
                        className="w-20 h-20 object-cover rounded-lg border"
                      />
                      <button
                        type="button"
                        onClick={() => setNewProduct({ ...newProduct, imageUrl: "" })}
                        className="ml-2 text-sm text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {uploading && <p className="text-sm text-blue-600">Uploading...</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Product description..."
                />
              </div>

              {/* Inventory Management */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Inventory Management</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="trackStock"
                      checked={newProduct.trackStock}
                      onChange={(e) => setNewProduct({ ...newProduct, trackStock: e.target.checked })}
                      className="mr-2"
                    />
                    <label htmlFor="trackStock" className="text-sm font-medium text-gray-700">
                      Track stock for this product
                    </label>
                  </div>

                  {newProduct.trackStock && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Initial Stock
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={newProduct.stock}
                          onChange={(e) => setNewProduct({ ...newProduct, stock: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Min Stock
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={newProduct.minStock}
                          onChange={(e) => setNewProduct({ ...newProduct, minStock: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Max Stock (Optional)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={newProduct.maxStock}
                          onChange={(e) => setNewProduct({ ...newProduct, maxStock: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !newProduct.name || newProduct.price <= 0 || !newProduct.category}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creating..." : "Create Product & Generate QR"}
              </button>
            </form>

            {error && <div className="mt-4 text-red-600 text-sm">{error}</div>}
            {success && <div className="mt-4 text-green-600 text-sm">{success}</div>}
          </div>

          {/* Product List with QR Codes */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Products</h2>
            
            {products.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">🛍️</div>
                <p>No products yet. Create your first product to generate QR codes!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {products.map((product) => (
                  <div key={product.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex items-start space-x-3 flex-1">
                        {product.imageUrl && (
                          <img 
                            src={product.imageUrl} 
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg border"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{product.name}</h3>
                          <p className="text-sm text-gray-600">{product.description}</p>
                          <p className="text-lg font-bold text-green-600">₹{product.price.toFixed(2)}</p>
                          {product.category && (
                            <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              {product.category}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-center space-y-2">
                        <div className="border-2 border-gray-200 p-2 rounded-lg">
                          <QRCodeCanvas value={product.qrCode} size={80} />
                        </div>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    
                    <div className="mt-3 text-xs text-gray-500 bg-gray-50 p-2 rounded">
                      <strong>QR Code:</strong> {product.qrCode}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
