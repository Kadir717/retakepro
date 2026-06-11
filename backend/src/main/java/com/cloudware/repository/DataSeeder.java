package com.cloudware.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * Creates the schema and seeds demo data on startup.
 *
 * Separated from the main application class so the startup logic
 * is easy to find and modify independently.
 */
@Component
public class DataSeeder {

    private final JdbcTemplate jdbc;

    public DataSeeder(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void seed() {
        createSchema();
        insertDemoData();
    }

    // ── Schema ────────────────────────────────────────────────────────────────

    private void createSchema() {
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS app_users (
                id         BIGSERIAL PRIMARY KEY,
                full_name  TEXT NOT NULL,
                email      TEXT NOT NULL UNIQUE,
                role       TEXT NOT NULL,
                department TEXT NOT NULL,
                password   TEXT NOT NULL
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id               BIGSERIAL PRIMARY KEY,
                sku              TEXT NOT NULL UNIQUE,
                name             TEXT NOT NULL,
                category         TEXT,
                size_range       TEXT,
                season           TEXT,
                wholesale_price  NUMERIC(10,2) NOT NULL DEFAULT 0,
                minimum_stock    INT NOT NULL DEFAULT 100
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS customers (
                id            BIGSERIAL PRIMARY KEY,
                company_name  TEXT NOT NULL,
                contact_person TEXT,
                email         TEXT,
                phone         TEXT,
                city          TEXT,
                segment       TEXT,
                credit_limit  NUMERIC(12,2) NOT NULL DEFAULT 10000
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS warehouses (
                id             BIGSERIAL PRIMARY KEY,
                name           TEXT NOT NULL,
                code           TEXT NOT NULL UNIQUE,
                city           TEXT,
                address        TEXT,
                active         BOOLEAN NOT NULL DEFAULT TRUE,
                capacity_units INT NOT NULL DEFAULT 5000
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS inventory (
                id                BIGSERIAL PRIMARY KEY,
                product_id        BIGINT NOT NULL REFERENCES products(id),
                warehouse_id      BIGINT NOT NULL REFERENCES warehouses(id),
                quantity          INT NOT NULL DEFAULT 0,
                reserved_quantity INT NOT NULL DEFAULT 0,
                UNIQUE (product_id, warehouse_id)
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                id           BIGSERIAL PRIMARY KEY,
                order_number TEXT NOT NULL UNIQUE,
                customer_id  BIGINT NOT NULL REFERENCES customers(id),
                status       TEXT NOT NULL DEFAULT 'NEW',
                total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
                priority     TEXT NOT NULL DEFAULT 'NORMAL',
                delivery_city TEXT,
                items        TEXT
            )""");

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS activity (
                id         BIGSERIAL PRIMARY KEY,
                area       TEXT NOT NULL,
                action     TEXT NOT NULL,
                description TEXT,
                created_at TEXT NOT NULL
            )""");
    }

    // ── Demo data ─────────────────────────────────────────────────────────────

    private void insertDemoData() {
        // Skip if already seeded
        Long count = jdbc.queryForObject("SELECT COUNT(*) FROM app_users", Long.class);
        if (count != null && count > 0) return;

        // Users
        insertUser("Admin User",       "admin@cloudware.local",     "ADMIN",             "IT",        "admin123");
        insertUser("Aziz Karimov",     "warehouse@cloudware.local", "WAREHOUSE_MANAGER", "Warehouse", "warehouse123");
        insertUser("Nilufar Rashidova","sales@cloudware.local",     "SALES_MANAGER",     "Sales",     "sales123");

        // Products
        insertProduct("CW-HDY-001", "Classic Hoodie Collection",    "Knitwear",   "S-XXL", "Winter",      18.50, 200);
        insertProduct("CW-TSH-210", "Premium Cotton T-Shirts",      "Basics",     "XS-XL", "All season",  6.80,  500);
        insertProduct("CW-JNS-502", "Slim-Fit Denim Jeans",         "Bottoms",    "28-38", "All season",  22.00, 150);
        insertProduct("CW-DRS-120", "Summer Floral Dress",          "Dresses",    "XS-L",  "Summer",      15.00, 120);
        insertProduct("CW-JKT-089", "Lightweight Bomber Jacket",    "Outerwear",  "S-XXL", "Spring",      34.00, 80);

        // Customers
        insertCustomer("Atlas Fashion Group",    "Madina Karimova",  "sales@atlas.example",   "+998 90 100 20 30", "Tashkent",  "VIP Retail Chain",     50000);
        insertCustomer("Samarkand Style Market", "Akmal Rakhimov",   "orders@style.example",  "+998 91 400 55 66", "Samarkand", "Regional Distributor", 28000);
        insertCustomer("Bukhara Textile Store",  "Dilnoza Juraeva",  "contact@bukhara.example","+998 93 700 11 22","Bukhara",   "Wholesale Partner",    35000);

        // Warehouses
        insertWarehouse("Tashkent Main Warehouse",   "TSH-MAIN", "Tashkent",  "Yakkasaray district logistics zone", 12000);
        insertWarehouse("Samarkand Regional Hub",    "SAM-R01",  "Samarkand", "Regional distribution centre",       7000);
        insertWarehouse("Fergana Fast Dispatch Hub", "FER-HUB",  "Fergana",   "Fast dispatch hub",                  4500);

        // Inventory [product][warehouse]
        int[][] stock = {
            {520, 330, 140},
            {900, 420, 260},
            {340, 190, 90},
            {160, 85,  35},
            {210, 60,  25}
        };
        for (int p = 1; p <= 5; p++) {
            for (int w = 1; w <= 3; w++) {
                int qty = stock[p - 1][w - 1];
                jdbc.update(
                    "INSERT INTO inventory (product_id, warehouse_id, quantity, reserved_quantity) VALUES (?,?,?,?)",
                    p, w, qty, Math.max(5, qty / 10)
                );
            }
        }

        // Orders
        insertOrder("CW-10001", 1, "SHIPPED",   2220, "HIGH",   "Tashkent",  "CW-HDY-001 × 120");
        insertOrder("CW-10002", 2, "PICKING",   1768, "NORMAL", "Samarkand", "CW-TSH-210 × 260");
        insertOrder("CW-10003", 3, "NEW",       1760, "HIGH",   "Bukhara",   "CW-JNS-502 × 80");
        insertOrder("CW-10004", 1, "DELIVERED", 1708, "NORMAL", "Tashkent",  "CW-DRS-120 × 70");

        // Activity log
        String now = Instant.now().toString();
        jdbc.update("INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "Cloud", "Deployment ready", "Two backend instances registered behind Nginx load balancer", now);
        jdbc.update("INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "WMS", "Stock checked", "Low stock items reviewed for Samarkand warehouse", now);
        jdbc.update("INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "CRM", "Customer updated", "VIP customer credit limit reviewed", now);
        jdbc.update("INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "ERP", "Order shipped", "CW-10001 shipped to Tashkent", now);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private void insertUser(String name, String email, String role, String dept, String pass) {
        jdbc.update(
            "INSERT INTO app_users (full_name,email,role,department,password) VALUES (?,?,?,?,?)",
            name, email, role, dept, pass
        );
    }

    private void insertProduct(String sku, String name, String cat, String sizes, String season, double price, int minStock) {
        jdbc.update(
            "INSERT INTO products (sku,name,category,size_range,season,wholesale_price,minimum_stock) VALUES (?,?,?,?,?,?,?)",
            sku, name, cat, sizes, season, price, minStock
        );
    }

    private void insertCustomer(String company, String contact, String email, String phone, String city, String segment, double credit) {
        jdbc.update(
            "INSERT INTO customers (company_name,contact_person,email,phone,city,segment,credit_limit) VALUES (?,?,?,?,?,?,?)",
            company, contact, email, phone, city, segment, credit
        );
    }

    private void insertWarehouse(String name, String code, String city, String addr, int cap) {
        jdbc.update(
            "INSERT INTO warehouses (name,code,city,address,active,capacity_units) VALUES (?,?,?,?,TRUE,?)",
            name, code, city, addr, cap
        );
    }

    private void insertOrder(String num, int custId, String status, double total, String priority, String city, String items) {
        jdbc.update(
            "INSERT INTO orders (order_number,customer_id,status,total_amount,priority,delivery_city,items) VALUES (?,?,?,?,?,?,?)",
            num, custId, status, total, priority, city, items
        );
    }
}
