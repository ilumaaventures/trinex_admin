import { useState, useEffect, useRef } from "react";
import { TechnicalIcon } from "../ui/TechnicalIcon";
import { Button } from "../ui/Button";
import { CATEGORIES, api } from "../../services/api";

const PRESET_IMAGES = [
  { label: "Transformers & Chokes", path: "/assets/products/transformers_chokes.jpg" },
  { label: "Resistors", path: "/assets/products/resistors.jpg" },
  { label: "Capacitors", path: "/assets/products/capacitors.jpg" },
  { label: "Microcircuits & ICs", path: "/assets/products/microcircuits.jpg" },
  { label: "Diodes & Transistors", path: "/assets/products/diodes_transistors.jpg" },
  { label: "Connectors", path: "/assets/products/connectors.jpg" },
  { label: "Motors & Servos", path: "/assets/products/motors_generators.jpg" },
  { label: "Switches & Fuses", path: "/assets/products/switches_fuses.jpg" },
];

function getInitialFormData(product, categoryList = []) {
  if (product) {
    const pn = product.partNumber || "";
    let catKey = product.categoryKey || "";
    let cat = product.category || "";
    if (catKey && !cat && categoryList.length > 0) {
      const match = categoryList.find((c) => (c.id || c.key) === catKey);
      if (match) cat = match.name;
    }
    return {
      id: product.id || product._id,
      partNumber: pn,
      category: cat,
      categoryKey: catKey,
      description: product.description || "",
      stock: product.stock ?? "",
      location: product.location || "",
      delivery: product.delivery || "",
      compliance: product.compliance || "",
      manufacturer: product.manufacturer || "",
      brand: product.brand || "",
      image: product.image || "",
    };
  }

  return {
    partNumber: "",
    category: "",
    categoryKey: "",
    description: "",
    stock: "",
    location: "",
    delivery: "",
    compliance: "",
    manufacturer: "",
    brand: "",
    image: "",
  };
}

export function ProductEditorModal({
  isOpen,
  product,
  categories = [],
  onSave,
  onClose,
  onOpenCreateCategory,
}) {
  const [activeTab, setActiveTab] = useState("basic");
  const [errors, setErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  const categoryList = categories && categories.length > 0 ? categories : CATEGORIES;
  const [formData, setFormData] = useState(() => getInitialFormData(product, categoryList));

  // Automatically select newly created category if none was selected
  const prevCategoriesLengthRef = useRef(categoryList.length);
  useEffect(() => {
    if (categoryList.length > prevCategoriesLengthRef.current && !formData.categoryKey) {
      const newestCategory = categoryList[categoryList.length - 1];
      if (newestCategory) {
        queueMicrotask(() => {
          setFormData((prev) => ({
            ...prev,
            categoryKey: newestCategory.id || newestCategory.key,
            category: newestCategory.name,
          }));
          setErrors((prev) => {
            const next = { ...prev };
            delete next.categoryKey;
            return next;
          });
        });
      }
    }
    prevCategoriesLengthRef.current = categoryList.length;
  }, [categoryList, formData.categoryKey]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? (value === "" ? "" : Number(value)) : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleCategoryChange = (e) => {
    const selectedKey = e.target.value;
    const cat = categoryList.find((c) => (c.id || c.key) === selectedKey);
    setFormData((prev) => ({
      ...prev,
      categoryKey: selectedKey,
      category: cat ? cat.name : (selectedKey ? selectedKey.toUpperCase() : ""),
    }));
    if (errors.categoryKey) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.categoryKey;
        return next;
      });
    }
  };

  // Image Upload Handler
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File exceeds 5MB size limit.");
      return;
    }

    setIsUploading(true);
    try {
      const url = await api.uploadImage(file);
      setFormData((prev) => ({
        ...prev,
        image: url,
        ogImage: prev.ogImage || url,
      }));
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload image.");
    } finally {
      setIsUploading(false);
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.partNumber.trim()) errs.partNumber = "Part Number (SKU) is required";
    if (!formData.categoryKey || !formData.categoryKey.trim()) {
      errs.categoryKey = "Product category is required (mandatory field)";
    }
    if (!formData.description.trim()) errs.description = "Technical description is required";
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setActiveTab("basic");
      return;
    }

    const finalProduct = {
      ...formData,
      partNumber: formData.partNumber.trim(),
      category: formData.category.trim(),
      categoryKey: formData.categoryKey.trim(),
    };

    onSave(finalProduct);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#E5EAE4] w-full max-w-5xl max-h-[92vh] flex flex-col rounded-[3px] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-[#315C3C] text-white px-6 py-4 flex items-center justify-between border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[2px] bg-[#527C50]/20 border border-[#527C50] flex items-center justify-center text-[#527C50]">
              <TechnicalIcon name="cpu" className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-heading font-extrabold tracking-wide uppercase">
                {product?.id || product?._id ? "Edit Product Details" : "Add New Product"}
              </h2>
              <p className="text-[11px] text-white/70 font-sans">
                INVENTORY MANAGEMENT &bull; admin.trinexsystems.in
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/60 hover:text-white transition-colors"
          >
            <TechnicalIcon name="x" className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white border-b border-[#E5EAE4] px-6 flex items-center gap-1 sm:gap-4 overflow-x-auto flex-shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("basic")}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "basic"
                ? "border-[#527C50] text-[#202B25]"
                : "border-transparent text-[#68736B] hover:text-[#202B25]"
            }`}
          >
            <TechnicalIcon name="layers" className="w-3.5 h-3.5" />
            <span>1. Product Details</span>
            {(errors.partNumber || errors.categoryKey || errors.description) && (
              <span className="w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("image")}
            className={`py-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "image"
                ? "border-[#527C50] text-[#202B25]"
                : "border-transparent text-[#68736B] hover:text-[#202B25]"
            }`}
          >
            <TechnicalIcon name="box" className="w-3.5 h-3.5" />
            <span>2. Image Asset</span>
          </button>
        </div>

        {/* Tab Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: BASIC COMPONENT SPECS */}
          {activeTab === "basic" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Part Number / SKU <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="partNumber"
                    value={formData.partNumber}
                    onChange={handleChange}
                    placeholder="e.g. TPP-95-40-400 or 2N2222A"
                    className={`w-full px-3.5 py-2.5 text-xs font-sans bg-white border ${
                      errors.partNumber ? "border-red-500" : "border-[#E5EAE4]"
                    } rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]`}
                  />
                  {errors.partNumber && (
                    <p className="text-[11px] text-red-500 mt-1 font-sans">
                      {errors.partNumber}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25]">
                      Product Category <span className="text-red-500">*</span>
                    </label>
                    {onOpenCreateCategory && (
                      <button
                        type="button"
                        onClick={onOpenCreateCategory}
                        className="text-[11px] font-sans text-[#527C50] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <TechnicalIcon name="plus" className="w-3 h-3" />
                        <span>Create Category</span>
                      </button>
                    )}
                  </div>
                  <select
                    name="categoryKey"
                    value={formData.categoryKey}
                    onChange={handleCategoryChange}
                    className={`w-full px-3.5 py-2.5 text-xs bg-white border ${
                      errors.categoryKey ? "border-red-500" : "border-[#E5EAE4]"
                    } rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]`}
                  >
                    <option value="">-- Select Category (Mandatory) --</option>
                    {categoryList.map((c) => (
                      <option key={c.id || c.key} value={c.id || c.key}>
                        {c.name} {c.subtitle ? `(${c.subtitle})` : ""}
                      </option>
                    ))}
                  </select>
                  {errors.categoryKey && (
                    <p className="text-[11px] text-red-500 mt-1 font-mono">
                      {errors.categoryKey}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                  Technical Specification / Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  rows={3}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Comprehensive technical details, tolerance, voltage, pin configuration, aerospace specs..."
                  className={`w-full px-3.5 py-2.5 text-xs bg-white border ${
                    errors.description ? "border-red-500" : "border-[#E5EAE4]"
                  } rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50] leading-relaxed`}
                />
                {errors.description && (
                  <p className="text-[11px] text-red-500 mt-1 font-mono">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    name="stock"
                    min="0"
                    value={formData.stock}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Stock Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Ready Stock (Delhi)"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Delivery Timeframe
                  </label>
                  <input
                    type="text"
                    name="delivery"
                    value={formData.delivery}
                    onChange={handleChange}
                    placeholder="e.g. Immediate Dispatch"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Mil-Spec Compliance
                  </label>
                  <input
                    type="text"
                    name="compliance"
                    value={formData.compliance}
                    onChange={handleChange}
                    placeholder="e.g. MIL-STD-883"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Manufacturer
                  </label>
                  <input
                    type="text"
                    name="manufacturer"
                    value={formData.manufacturer}
                    onChange={handleChange}
                    placeholder="Verified OEM / Manufacturer name (optional)"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Brand
                  </label>
                  <input
                    type="text"
                    name="brand"
                    value={formData.brand}
                    onChange={handleChange}
                    placeholder="Verified Brand name (optional)"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: IMAGE ASSETS */}
          {activeTab === "image" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                      Upload Product Photo
                    </label>
                    <label className="border-2 border-dashed border-[#E5EAE4] hover:border-[#527C50] rounded-[3px] p-6 flex flex-col items-center justify-center cursor-pointer bg-white transition-colors group">
                      <TechnicalIcon
                        name="upload"
                        className="w-8 h-8 text-[#68736B] group-hover:text-[#527C50] transition-colors mb-2"
                      />
                      <span className="text-xs font-bold text-[#202B25]">
                        {isUploading ? "Uploading to Server..." : "Click or drag image file here"}
                      </span>
                      <span className="text-[11px] text-[#68736B] mt-1">
                        PNG, JPG, WEBP up to 5MB
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploading}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                      Or Direct Image URL / Path
                    </label>
                    <input
                      type="text"
                      name="image"
                      value={formData.image}
                      onChange={handleChange}
                      placeholder="https://... or /assets/products/..."
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E5EAE4] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#527C50]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-1.5">
                    Image Live Preview
                  </label>
                  <div className="border border-[#E5EAE4] rounded-[3px] overflow-hidden bg-white shadow-sm p-3">
                    <div className="h-52 bg-[#315C3C]/5 rounded-[2px] overflow-hidden flex items-center justify-center">
                      {formData.image ? (
                        <img
                          src={formData.image}
                          alt={formData.partNumber || "Product"}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-xs text-[#68736B] font-mono">
                          No Image Attached
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#202B25] mb-2">
                  Or Pick From High-Precision Pre-Packaged Defence Visuals
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.path}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          image: preset.path,
                        }))
                      }
                      className={`p-2 rounded-[2px] border text-left transition-all ${
                        formData.image === preset.path
                          ? "border-[#527C50] bg-[#527C50]/10"
                          : "border-[#E5EAE4] bg-white hover:border-[#E5EAE4]"
                      }`}
                    >
                      <img
                        src={preset.path}
                        alt={preset.label}
                        className="w-full h-16 object-cover rounded-[1px] mb-1.5"
                      />
                      <span className="text-[10.5px] font-medium text-[#202B25] block truncate">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="pt-4 border-t border-[#E5EAE4] flex items-center justify-between gap-3">
            <div className="text-xs text-[#68736B] font-sans font-medium">
              Status: <span className="text-[#527C50] font-bold">READY TO PUBLISH</span>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={onClose}>
                CANCEL
              </Button>
              <Button variant="primary" type="submit">
                {product?.id || product?._id ? "SAVE CHANGES" : "PUBLISH PRODUCT"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
