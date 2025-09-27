// src/pages/Home.jsx
import React, { useState, useMemo, useEffect } from "react";
import { NavLink } from "react-router-dom";
import "../styles/Home.css";
import axios from "axios";

const API_URL = "http://localhost:3000/api/products";

const TYPES = [
  { key: "combo", label: "Combo - Đóng gói" },
  { key: "hanghoa", label: "Hàng hóa" },
  { key: "dichvu", label: "Dịch vụ" },
];

export default function Home() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState("new");
  const [editingCode, setEditingCode] = useState(null);
  const [form, setForm] = useState({
    code: "",
    name: "",
    type: "hanghoa",
    price: "",
    cost: "",
    stock: "0",
    reorder: "0",
  });
  const [err, setErr] = useState("");
  const [codeErr, setCodeErr] = useState("");

  const [history, setHistory] = useState({});
  const [showHistory, setShowHistory] = useState(false);
  const [historyCode, setHistoryCode] = useState("");

  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState(
    new Set(TYPES.map((t) => t.key))
  );
  const [stockFilter, setStockFilter] = useState("all");

  const [page, setPage] = useState(1);
  const pageSize = 10;

  // ===== FETCH DATA =====
  const fetchProducts = async () => {
    try {
      const res = await axios.get(API_URL);
      const mapped = res.data.map((p) => ({
        code: p.product_code,
        name: p.product_name,
        type: p.category,
        price: p.price,
        cost: p.cost_price,
        stock: p.quantity,
        reorder: p.reorder_point,
      }));
      setItems(mapped);
    } catch (err) {
      console.error("Lỗi khi load sản phẩm:", err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // ===== FILTER =====
  const filtered = useMemo(() => {
    return items.filter((it) => {
      const matchQ = (it.code + " " + it.name)
        .toLowerCase()
        .includes(q.trim().toLowerCase());
      const matchType = typeFilter.has(it.type);
      let matchStock = true;
      const below = it.stock > 0 && it.stock < it.reorder;
      const over = it.reorder > 0 && it.stock >= it.reorder;
      const inStock = it.stock > 0;
      const oos = it.stock <= 0;
      switch (stockFilter) {
        case "below":
          matchStock = below;
          break;
        case "over":
          matchStock = over;
          break;
        case "in":
          matchStock = inStock;
          break;
        case "oos":
          matchStock = oos;
          break;
        default:
          matchStock = true;
      }
      return matchQ && matchType && matchStock;
    });
  }, [items, q, typeFilter, stockFilter]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageClamped = Math.min(page, totalPages);
  const startIdx = (pageClamped - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  // ===== HELPERS =====
  const toggleType = (key) => {
    const next = new Set(typeFilter);
    next.has(key) ? next.delete(key) : next.add(key);
    setTypeFilter(next);
    setPage(1);
  };

  const setStock = (key) => {
    setStockFilter(key);
    setPage(1);
  };

  const existsCode = (code, except) => {
    const x = (code || "").trim().toLowerCase();
    const ex = (except || "").trim().toLowerCase();
    return items.some(
      (it) => it.code.toLowerCase() === x && it.code.toLowerCase() !== ex
    );
  };

  const validateCode = (val) => {
    if (!val.trim()) return "Mã hàng là bắt buộc.";
    const except = mode === "edit" ? editingCode : null;
    if (existsCode(val, except)) return `Mã hàng "${val}" đã tồn tại.`;
    return "";
  };

  const logHistory = (type, oldI, newI) => {
    const rec = {
      ts: Date.now(),
      type,
      codeFrom: oldI?.code,
      codeTo: newI?.code,
      snapshot: newI ? { ...newI } : null,
    };
    setHistory((prev) => {
      const next = { ...prev };
      const keys = new Set([oldI?.code, newI?.code].filter(Boolean));
      keys.forEach((k) => {
        next[k] = [{ ...rec }, ...(next[k] || [])];
      });
      return next;
    });
  };

  const records = useMemo(() => {
    if (historyCode === "") {
      const merged = [];
      Object.values(history).forEach((list) => merged.push(...list));
      return merged.sort((a, b) => b.ts - a.ts);
    }
    return history[historyCode] || [];
  }, [history, historyCode]);

  // ===== FORM =====
  const openNew = () => {
    setMode("new");
    setEditingCode(null);
    setErr("");
    setCodeErr("");
    setForm({
      code: "",
      name: "",
      type: "hanghoa",
      price: "",
      cost: "",
      stock: "0",
      reorder: "0",
    });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setMode("edit");
    setEditingCode(item.code);
    setErr("");
    setCodeErr("");
    setForm({
      ...item,
      price: String(item.price),
      cost: String(item.cost),
      stock: String(item.stock),
      reorder: String(item.reorder),
    });
    setShowForm(true);
  };

  const saveForm = async (e) => {
    e.preventDefault();
    const code = form.code.trim(),
      name = form.name.trim();
    const dup = validateCode(code);
    if (dup) {
      setCodeErr(dup);
      setErr("Mã hàng trùng hoặc không hợp lệ.");
      return;
    }
    if (!name) {
      setErr("Tên hàng là bắt buộc.");
      return;
    }

    const next = {
      ...form,
      price: Number(form.price || 0),
      cost: Number(form.cost || 0),
      stock: parseInt(form.stock || 0),
      reorder: parseInt(form.reorder || 0),
    };

    try {
      if (mode === "new") {
        await axios.post(API_URL, next);
        logHistory("create", null, next);
      } else {
        await axios.put(`${API_URL}/${editingCode}`, next);
        logHistory("update", { code: editingCode }, next);
      }
      await fetchProducts();
      setPage(1);
      setShowForm(false);
      setErr("");
      setCodeErr("");
    } catch (err) {
      setErr("Không thể lưu sản phẩm.");
      console.error(err);
    }
  };

  const deleteItem = async (code) => {
    if (!window.confirm(`Bạn có chắc muốn xóa "${code}"?`)) return;
    const oldItem = items.find((it) => it.code === code);
    try {
      await axios.delete(`${API_URL}/${code}`);
      await fetchProducts();
      logHistory("delete", oldItem, null);
    } catch (err) {
      console.error(err);
    }
  };

  const openHistory = (code) => {
    setHistoryCode(code ?? "");
    setShowHistory(true);
  };
  // ===== RENDER =====
  return (
    <div className="kv-app">
      {/* TOPBAR */}
      <div className="kv-topbar">
        <div className="kv-topbar-left">
          <div className="kv-brand">
            Kiot<span>Lite</span>
          </div>
          <nav className="kv-nav">
            <button className="kv-nav-item">Tổng quan</button>
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `kv-nav-item ${isActive ? "active" : ""}`
              }
            >
              Hàng hóa
            </NavLink>
            <NavLink
              to="/report"
              className={({ isActive }) =>
                `kv-nav-item ${isActive ? "active" : ""}`
              }
            >
              Báo cáo
            </NavLink>
          </nav>
        </div>
      </div>

      <div className="kv-shell">
        {/* SIDEBAR */}
        <aside className="kv-sidebar">
          <div className="kv-panel">
            <div className="kv-panel-title">Tìm kiếm</div>
            <input
              className="kv-input"
              placeholder="Theo mã, tên..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="kv-panel">
            <div className="kv-panel-title">Loại hàng</div>
            <div className="kv-checklist">
              {TYPES.map((t) => (
                <label key={t.key} className="kv-check">
                  <input
                    type="checkbox"
                    checked={typeFilter.has(t.key)}
                    onChange={() => toggleType(t.key)}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="kv-panel">
            <div className="kv-panel-title">Tồn kho</div>
            <div className="kv-radiolist">
              <label className="kv-check">
                <input
                  type="radio"
                  name="stock"
                  checked={stockFilter === "all"}
                  onChange={() => setStock("all")}
                />
                <span>Tất cả</span>
              </label>
              <label className="kv-check">
                <input
                  type="radio"
                  name="stock"
                  checked={stockFilter === "below"}
                  onChange={() => setStock("below")}
                />
                <span>Dưới ROP</span>
              </label>
              <label className="kv-check">
                <input
                  type="radio"
                  name="stock"
                  checked={stockFilter === "over"}
                  onChange={() => setStock("over")}
                />
                <span>Vượt ROP</span>
              </label>
              <label className="kv-check">
                <input
                  type="radio"
                  name="stock"
                  checked={stockFilter === "in"}
                  onChange={() => setStock("in")}
                />
                <span>Có hàng</span>
              </label>
              <label className="kv-check">
                <input
                  type="radio"
                  name="stock"
                  checked={stockFilter === "oos"}
                  onChange={() => setStock("oos")}
                />
                <span>Hết hàng</span>
              </label>
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="kv-main">
          <div className="kv-main-head">
            <h2>Hàng hóa</h2>
            <div className="kv-actions">
              <button className="kv-btn kv-btn-green" onClick={openNew}>
                + Thêm mới
              </button>
            </div>
          </div>

          {/* Bảng dữ liệu */}
          <table className="kv-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tên</th>
                <th>Loại</th>
                <th>Giá bán</th>
                <th>Giá vốn</th>
                <th>Tồn kho</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {visible.length ? (
                visible.map((it) => (
                  <tr key={it.code}>
                    <td>{it.code}</td>
                    <td>{it.name}</td>
                    <td>{it.type}</td>
                    <td>{it.price}</td>
                    <td>{it.cost}</td>
                    <td>{it.stock}</td>
                    <td>
                      <button onClick={() => openEdit(it)}>Sửa</button>
                      <button onClick={() => deleteItem(it.code)}>Xóa</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center" }}>
                    Chưa có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {/* PHÂN TRANG */}
          {totalPages > 1 && (
            <div className="kv-pagination">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                {"<"}
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pNum) => (
                  <button
                    key={pNum}
                    className={pNum === page ? "active" : ""}
                    onClick={() => setPage(pNum)}
                  >
                    {pNum}
                  </button>
                )
              )}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                {">"}
              </button>
            </div>
          )}
        </main>
      </div>

      {/* FORM THÊM/SỬA */}
      {showForm && (
        <div className="kv-modal">
          <form className="kv-form" onSubmit={saveForm}>
            <h3>
              {mode === "new" ? "Thêm mới hàng hóa" : `Sửa: ${editingCode}`}
            </h3>
            <div className="kv-form-row">
              <label>Mã hàng</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
              {codeErr && <div className="kv-error">{codeErr}</div>}
            </div>
            <div className="kv-form-row">
              <label>Tên hàng</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="kv-form-row">
              <label>Loại</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                {TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="kv-form-row">
              <label>Giá bán</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="kv-form-row">
              <label>Giá vốn</label>
              <input
                type="number"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </div>
            <div className="kv-form-row">
              <label>Tồn kho</label>
              <input
                type="number"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div className="kv-form-row">
              <label>ROP</label>
              <input
                type="number"
                value={form.reorder}
                onChange={(e) => setForm({ ...form, reorder: e.target.value })}
              />
            </div>
            {err && <div className="kv-error">{err}</div>}
            <div className="kv-form-actions">
              <button type="submit">Lưu</button>
              <button type="button" onClick={() => setShowForm(false)}>
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lịch sử */}
      {showHistory && (
        <div className="kv-modal">
          <div className="kv-form">
            <h3>Lịch sử {historyCode || "tất cả"}</h3>
            <table className="kv-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Hành động</th>
                  <th>Mã</th>
                </tr>
              </thead>
              <tbody>
                {records.length ? (
                  records.map((r) => (
                    <tr key={r.ts}>
                      <td>{new Date(r.ts).toLocaleString()}</td>
                      <td>{r.type}</td>
                      <td>{r.codeTo || r.codeFrom}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3}>Chưa có lịch sử</td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="kv-form-actions">
              <button onClick={() => setShowHistory(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
