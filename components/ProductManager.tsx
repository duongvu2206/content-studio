"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import type { Product } from "@/types";

const CATEGORIES = ["Laptop", "PC / Linh kiện", "Camera AI", "Phần mềm", "Khác"];

const emptyForm = {
  name: "",
  category: "Laptop",
  specs: {} as Record<string, string>,
  notes: "",
};

export default function ProductManager() {
  const { products, addProduct, updateProduct, deleteProduct } = useStore();
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [newSpecKey, setNewSpecKey] = useState("");
  const [newSpecVal, setNewSpecVal] = useState("");
  const [open, setOpen] = useState(false);

  function openAdd() {
    setForm(emptyForm);
    setEditId(null);
    setOpen(true);
  }

  function openEdit(p: Product) {
    setForm({ name: p.name, category: p.category, specs: { ...p.specs }, notes: p.notes ?? "" });
    setEditId(p.id);
    setOpen(true);
  }

  function addSpec() {
    if (!newSpecKey.trim()) return;
    setForm((f) => ({ ...f, specs: { ...f.specs, [newSpecKey.trim()]: newSpecVal.trim() } }));
    setNewSpecKey("");
    setNewSpecVal("");
  }

  function removeSpec(key: string) {
    setForm((f) => {
      const specs = { ...f.specs };
      delete specs[key];
      return { ...f, specs };
    });
  }

  function handleSave() {
    if (!form.name.trim()) return;
    if (editId) {
      updateProduct(editId, { name: form.name, category: form.category, specs: form.specs, notes: form.notes });
    } else {
      addProduct({ name: form.name, category: form.category, specs: form.specs, notes: form.notes });
    }
    setOpen(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Bảng thông số sản phẩm</h2>
        <button onClick={openAdd} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700">
          + Thêm sản phẩm
        </button>
      </div>

      {products.length === 0 ? (
        <p className="text-gray-500 text-sm">Chưa có sản phẩm nào. Thêm sản phẩm để AI dùng thông số chính xác.</p>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="border rounded-lg p-4 bg-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{p.name}</p>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{p.category}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(p)} className="text-sm text-blue-600 hover:underline">Sửa</button>
                  <button onClick={() => deleteProduct(p.id)} className="text-sm text-red-500 hover:underline">Xóa</button>
                </div>
              </div>
              {Object.keys(p.specs).length > 0 && (
                <div className="mt-2 text-xs text-gray-600 grid grid-cols-2 gap-1">
                  {Object.entries(p.specs).map(([k, v]) => (
                    <div key={k}><span className="font-medium">{k}:</span> {v}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <h3 className="font-semibold text-lg mb-4">{editId ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h3>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Tên sản phẩm *</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                  placeholder="VD: Laptop Asus Vivobook 15"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Danh mục</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Thông số kỹ thuật</label>
                <div className="mt-2 space-y-1">
                  {Object.entries(form.specs).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-2 text-sm bg-gray-50 px-3 py-1.5 rounded">
                      <span className="font-medium w-24 shrink-0">{k}</span>
                      <span className="flex-1">{v}</span>
                      <button onClick={() => removeSpec(k)} className="text-red-400 hover:text-red-600">×</button>
                    </div>
                  ))}
                  <div className="flex gap-2 mt-2">
                    <input
                      className="border rounded px-2 py-1 text-sm w-28"
                      placeholder="Thuộc tính"
                      value={newSpecKey}
                      onChange={(e) => setNewSpecKey(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addSpec()}
                    />
                    <input
                      className="border rounded px-2 py-1 text-sm flex-1"
                      placeholder="Giá trị"
                      value={newSpecVal}
                      onChange={(e) => setNewSpecVal(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addSpec()}
                    />
                    <button onClick={addSpec} className="bg-gray-200 px-3 py-1 rounded text-sm hover:bg-gray-300">+</button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Ghi chú thêm</label>
                <textarea
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                  rows={2}
                  placeholder="VD: sản phẩm chạy tốt cho văn phòng, giá tầm trung..."
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex gap-2 mt-5 justify-end">
              <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border text-sm hover:bg-gray-50">
                Hủy
              </button>
              <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700">
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
