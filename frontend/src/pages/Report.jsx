// src/pages/Report.jsx
import React, { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import "../styles/Home.css";

const ITEM_DICT = {
  NU016: "Thắt lưng nơ màu vàng",
  NU015: "Thắt lưng nơ HEX xanh lá",
  NU014: "Thắt lưng DKNY màu xanh",
  NU013: "Thắt lưng ZAA màu nâu",
  NU012: "Giày nữ màu xanh bông",
  NU011: "Giày nữ màu xanh bông",
  NU010: "Giày nữ màu nâu trầm",
  NU009: "Giày nữ màu trắng",
  NU008: "Túi xách nơ màu xanh dương",
  NU007: "Ví màu xanh lá cây",
  NU006: "Dây nịt bản nhỏ đen",
  DV001: "Gói vệ sinh phụ kiện",
  CB001: "Combo thắt lưng + ví",
  NU005: "Túi xách trơn be",
  NU004: "Khăn lụa HN",
};

const SALES = [
  { date: "2025-09-21", code: "NU016", qty: 1, price: 4300000 },
  { date: "2025-09-21", code: "NU015", qty: 2, price: 270000 },
  { date: "2025-09-20", code: "NU008", qty: 1, price: 1899000 },
  { date: "2025-09-18", code: "NU007", qty: 3, price: 1849000 },
  { date: "2025-09-15", code: "CB001", qty: 1, price: 1990000 },
  { date: "2025-08-30", code: "NU010", qty: 1, price: 1599000 },
  { date: "2025-08-25", code: "NU007", qty: 1, price: 1849000 },
  { date: "2025-08-10", code: "NU004", qty: 5, price: 199000 },
  { date: "2025-07-05", code: "NU005", qty: 1, price: 899000 },
  { date: "2025-07-01", code: "NU014", qty: 1, price: 320000 },
  { date: "2024-12-12", code: "NU013", qty: 2, price: 242000 },
  { date: "2024-06-02", code: "NU006", qty: 3, price: 149000 },
];

const toTs = (dstr) => new Date(`${dstr}T00:00:00`).getTime();
const nf = new Intl.NumberFormat("vi-VN");

function rangeForDay(dayFrom, dayTo) {
  const s = new Date(`${dayFrom}T00:00:00`);
  const e = new Date(`${dayTo}T23:59:59.999`);
  return [s.getTime(), e.getTime()];
}
function rangeForMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  const s = new Date(y, m - 1, 1, 0, 0, 0, 0);
  const e = new Date(y, m, 0, 23, 59, 59, 999);
  return [s.getTime(), e.getTime()];
}
function rangeForYear(y) {
  const yy = Number(y);
  const s = new Date(yy, 0, 1, 0, 0, 0, 0);
  const e = new Date(yy, 11, 31, 23, 59, 59, 999);
  return [s.getTime(), e.getTime()];
}

export default function Report() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");

  const [mode, setMode] = useState("month");
  const [dayFrom, setDayFrom] = useState(`${yyyy}-${mm}-01`);
  const [dayTo, setDayTo] = useState(`${yyyy}-${mm}-${dd}`);
  const [monthVal, setMonthVal] = useState(`${yyyy}-${mm}`);
  const [yearVal, setYearVal] = useState(String(yyyy));
  const [codeFilter, setCodeFilter] = useState("");

  const availYears = useMemo(() => {
    const ys = new Set(
      SALES.map((s) => new Date(`${s.date}T00:00:00`).getFullYear())
    );
    return Array.from(ys).sort((a, b) => b - a);
  }, []);

  const [startTs, endTs] = useMemo(() => {
    if (mode === "day") return rangeForDay(dayFrom, dayTo);
    if (mode === "month") return rangeForMonth(monthVal);
    return rangeForYear(yearVal);
  }, [mode, dayFrom, dayTo, monthVal, yearVal]);

  const rows = useMemo(() => {
    const agg = {};
    for (const s of SALES) {
      if (codeFilter && s.code !== codeFilter) continue;
      const ts = toTs(s.date);
      if (ts < startTs || ts > endTs) continue;
      const key = s.code;
      if (!agg[key])
        agg[key] = {
          code: key,
          name: ITEM_DICT[key] || key,
          qty: 0,
          revenue: 0,
          orders: 0,
        };
      agg[key].qty += s.qty;
      agg[key].revenue += s.qty * s.price;
      agg[key].orders += 1;
    }
    const list = Object.values(agg).sort((a, b) => b.revenue - a.revenue);
    const total = list.reduce(
      (t, r) => {
        t.qty += r.qty;
        t.revenue += r.revenue;
        t.orders += r.orders;
        return t;
      },
      { qty: 0, revenue: 0, orders: 0 }
    );
    return { list, total };
  }, [startTs, endTs, codeFilter]);

  const series = useMemo(() => {
    const points = [];
    const map = new Map();

    const pushKey = (key, label) => {
      if (!map.has(key)) {
        map.set(key, { key, label, revenue: 0 });
        points.push(map.get(key));
      }
      return map.get(key);
    };

    if (mode === "year") {
      const year = Number(yearVal);
      for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, "0");
        pushKey(`${year}-${mm}`, `${mm}/${year}`);
      }
      for (const s of SALES) {
        if (codeFilter && s.code !== codeFilter) continue;
        const ts = toTs(s.date);
        if (ts < startTs || ts > endTs) continue;
        const key = s.date.slice(0, 7);
        const p = map.get(key);
        if (p) p.revenue += s.qty * s.price;
      }
    } else {
      const start = new Date(startTs);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endTs);
      end.setHours(0, 0, 0, 0);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        const key = `${y}-${m}-${dd}`;
        pushKey(key, `${dd}/${m}`);
      }
      for (const s of SALES) {
        if (codeFilter && s.code !== codeFilter) continue;
        const ts = toTs(s.date);
        if (ts < startTs || ts > endTs) continue;
        const p = map.get(s.date);
        if (p) p.revenue += s.qty * s.price;
      }
    }

    return points;
  }, [mode, startTs, endTs, yearVal, codeFilter]);

  function exportExcel() {
    const header = ["Mã hàng", "Tên hàng", "Số lượng", "Đơn hàng", "Doanh thu"];
    const data = rows.list.map((r) => [
      r.code,
      r.name,
      r.qty,
      r.orders,
      r.revenue,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws["!cols"] = [
      { wch: 12 },
      { wch: 40 },
      { wch: 10 },
      { wch: 10 },
      { wch: 14 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "BaoCao");
    XLSX.writeFile(wb, "bao-cao-doanh-thu.xlsx");
  }

  return (
    <div className="kv-app">
      {/* TOPBAR */}
      <div className="kv-topbar">
        <div className="kv-topbar-left">
          <div className="kv-brand">
            Kiot<span>Lite</span>
          </div>
          <nav className="kv-nav">
            <NavLink
              to="/overview"
              className={({ isActive }) =>
                `kv-nav-item ${isActive ? "active" : ""}`
              }
            >
              Tổng quan
            </NavLink>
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
            <div className="kv-panel-title">Chọn kỳ báo cáo</div>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="kv-input"
            >
              <option value="day">Theo ngày</option>
              <option value="month">Theo tháng</option>
              <option value="year">Theo năm</option>
            </select>
            {mode === "day" && (
              <>
                <input
                  type="date"
                  value={dayFrom}
                  onChange={(e) => setDayFrom(e.target.value)}
                  className="kv-input"
                />
                <input
                  type="date"
                  value={dayTo}
                  onChange={(e) => setDayTo(e.target.value)}
                  className="kv-input"
                />
              </>
            )}
            {mode === "month" && (
              <input
                type="month"
                value={monthVal}
                onChange={(e) => setMonthVal(e.target.value)}
                className="kv-input"
              />
            )}
            {mode === "year" && (
              <select
                value={yearVal}
                onChange={(e) => setYearVal(e.target.value)}
                className="kv-input"
              >
                {availYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="kv-panel">
            <div className="kv-panel-title">Mặt hàng</div>
            <select
              value={codeFilter}
              onChange={(e) => setCodeFilter(e.target.value)}
              className="kv-input"
            >
              <option value="">Tất cả</option>
              {Object.entries(ITEM_DICT).map(([c, n]) => (
                <option key={c} value={c}>
                  {c} - {n}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* MAIN */}
        <main className="kv-main">
          <div className="kv-main-head">
            <h2>Báo cáo</h2>
            <div className="kv-actions">
              <button className="kv-btn kv-btn-green" onClick={exportExcel}>
                Xuất Excel
              </button>
            </div>
          </div>

          {/* Bảng dữ liệu */}
          <table className="kv-table">
            <thead>
              <tr>
                <th>Mã hàng</th>
                <th>Tên hàng</th>
                <th>Số lượng</th>
                <th>Đơn hàng</th>
                <th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {rows.list.length ? (
                rows.list.map((r) => (
                  <tr key={r.code}>
                    <td>{r.code}</td>
                    <td>{r.name}</td>
                    <td>{r.qty}</td>
                    <td>{r.orders}</td>
                    <td>{nf.format(r.revenue)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Không có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>
                  <b>Tổng cộng</b>
                </td>
                <td>
                  <b>{rows.total.qty}</b>
                </td>
                <td>
                  <b>{rows.total.orders}</b>
                </td>
                <td>
                  <b>{nf.format(rows.total.revenue)}</b>
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Biểu đồ */}
          <div style={{ width: "100%", height: 300, marginTop: 20 }}>
            <ResponsiveContainer>
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(v) => nf.format(v)} />
                <Line type="monotone" dataKey="revenue" stroke="#82ca9d" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </main>
      </div>
    </div>
  );
}
