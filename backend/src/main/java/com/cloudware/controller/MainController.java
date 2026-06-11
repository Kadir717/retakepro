package com.cloudware.controller;

import com.cloudware.dto.Dtos.*;
import com.cloudware.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.Instant;
import java.util.*;

/**
 * Main REST controller.
 *
 * All endpoints are under /api. Authentication is enforced via AuthService.
 * Business logic that grows beyond a few lines should be extracted to
 * dedicated service classes.
 */
@RestController
@RequestMapping("/api")
public class MainController {

    private final JdbcTemplate jdbc;
    private final AuthService authService;

    @Value("${app.instance-id:local-backend}")
    String instanceId;

    public MainController(JdbcTemplate jdbc, AuthService authService) {
        this.jdbc = jdbc;
        this.authService = authService;
    }

    // ── Health ────────────────────────────────────────────────────────────────

    @GetMapping("/health")
    Map<String, Object> health() {
        return Map.of("status", "UP", "service", "cloudware-pro", "instanceId", instanceId);
    }

    // ── Auth ──────────────────────────────────────────────────────────────────

    @PostMapping("/auth/login")
    LoginResponse login(@RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @GetMapping("/auth/me")
    UserDto me(@RequestHeader("Authorization") String auth) {
        return authService.require(auth);
    }

    // ── Dashboard ─────────────────────────────────────────────────────────────

    @GetMapping("/dashboard/summary")
    DashboardDto dashboard(@RequestHeader("Authorization") String auth) {
        authService.require(auth);

        long totalOrders  = query("SELECT COUNT(*) FROM orders");
        long activeOrders = query("SELECT COUNT(*) FROM orders WHERE status NOT IN ('DELIVERED','CANCELLED')");
        long customers    = query("SELECT COUNT(*) FROM customers");
        long products     = query("SELECT COUNT(*) FROM products");

        int totalStock = Optional.ofNullable(
            jdbc.queryForObject("SELECT COALESCE(SUM(quantity),0) FROM inventory", Integer.class)
        ).orElse(0);

        double revenue = Optional.ofNullable(
            jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_amount),0) FROM orders WHERE status IN ('SHIPPED','DELIVERED')",
                Double.class
            )
        ).orElse(0.0);

        Map<String, Long> byStatus = new LinkedHashMap<>();
        jdbc.query(
            "SELECT status, COUNT(*) AS c FROM orders GROUP BY status ORDER BY status",
            (RowCallbackHandler) rs -> byStatus.put(rs.getString("status"), rs.getLong("c"))
        );

        List<ActivityDto> activities = jdbc.query(
            "SELECT area, action, description, created_at FROM activity ORDER BY id DESC LIMIT 8",
            (rs, rowNum) -> new ActivityDto(
                rs.getString("area"), rs.getString("action"),
                rs.getString("description"), rs.getString("created_at")
            )
        );

        return new DashboardDto(
            totalOrders, activeOrders, customers, products,
            totalStock, revenue, instanceId, activities, byStatus
        );
    }

    // ── Products ──────────────────────────────────────────────────────────────

    @GetMapping("/products")
    List<ProductDto> getProducts(@RequestHeader("Authorization") String auth) {
        authService.require(auth);
        return jdbc.query(
            "SELECT * FROM products ORDER BY id",
            (rs, i) -> new ProductDto(
                rs.getLong("id"), rs.getString("sku"), rs.getString("name"),
                rs.getString("category"), rs.getString("size_range"),
                rs.getString("season"), rs.getDouble("wholesale_price"),
                rs.getInt("minimum_stock")
            )
        );
    }

    @PostMapping("/products")
    ProductDto createProduct(
        @RequestHeader("Authorization") String auth,
        @RequestBody Map<String, Object> body
    ) {
        authService.require(auth);
        jdbc.update(
            "INSERT INTO products (sku,name,category,size_range,season,wholesale_price,minimum_stock) VALUES (?,?,?,?,?,?,?)",
            str(body, "sku"), str(body, "name"),
            body.getOrDefault("category", "New Collection"),
            body.getOrDefault("sizeRange", "S-XL"),
            body.getOrDefault("season", "All season"),
            toDouble(body.getOrDefault("wholesalePrice", 12.5)),
            toInt(body.getOrDefault("minimumStock", 100))
        );
        List<ProductDto> all = getProducts(auth);
        return all.get(all.size() - 1);
    }

    // ── Customers ─────────────────────────────────────────────────────────────

    @GetMapping("/customers")
    List<CustomerDto> getCustomers(@RequestHeader("Authorization") String auth) {
        authService.require(auth);
        return jdbc.query(
            "SELECT * FROM customers ORDER BY id",
            (rs, i) -> new CustomerDto(
                rs.getLong("id"), rs.getString("company_name"),
                rs.getString("contact_person"), rs.getString("email"),
                rs.getString("phone"), rs.getString("city"),
                rs.getString("segment"), rs.getDouble("credit_limit")
            )
        );
    }

    @PostMapping("/customers")
    CustomerDto createCustomer(
        @RequestHeader("Authorization") String auth,
        @RequestBody Map<String, Object> body
    ) {
        authService.require(auth);
        jdbc.update(
            "INSERT INTO customers (company_name,contact_person,email,phone,city,segment,credit_limit) VALUES (?,?,?,?,?,?,?)",
            str(body, "companyName"),
            body.getOrDefault("contactPerson", "New Contact"),
            body.getOrDefault("email", "new@example.local"),
            body.getOrDefault("phone", "+998 90 000 00 00"),
            body.getOrDefault("city", "Tashkent"),
            body.getOrDefault("segment", "New Lead"),
            toDouble(body.getOrDefault("creditLimit", 10000))
        );
        List<CustomerDto> all = getCustomers(auth);
        return all.get(all.size() - 1);
    }

    // ── Warehouses ────────────────────────────────────────────────────────────

    @GetMapping("/inventory/warehouses")
    List<WarehouseDto> getWarehouses(@RequestHeader("Authorization") String auth) {
        authService.require(auth);
        return jdbc.query(
            "SELECT * FROM warehouses ORDER BY id",
            (rs, i) -> new WarehouseDto(
                rs.getLong("id"), rs.getString("name"), rs.getString("code"),
                rs.getString("city"), rs.getString("address"),
                rs.getBoolean("active"), rs.getInt("capacity_units")
            )
        );
    }

    // ── Inventory ─────────────────────────────────────────────────────────────

    @GetMapping("/inventory")
    List<InventoryDto> getInventory(@RequestHeader("Authorization") String auth) {
        authService.require(auth);
        return jdbc.query(
            """
            SELECT i.id, p.id AS product_id, p.sku, p.name AS product_name,
                   p.minimum_stock, w.name AS warehouse,
                   i.quantity, i.reserved_quantity
            FROM inventory i
            JOIN products p ON p.id = i.product_id
            JOIN warehouses w ON w.id = i.warehouse_id
            ORDER BY i.id
            """,
            (rs, i) -> {
                int qty      = rs.getInt("quantity");
                int reserved = rs.getInt("reserved_quantity");
                int avail    = qty - reserved;
                int minStock = rs.getInt("minimum_stock");

                String status = avail <= minStock / 2 ? "CRITICAL"
                              : avail <= minStock      ? "LOW"
                                                       : "HEALTHY";

                return new InventoryDto(
                    rs.getLong("id"), rs.getLong("product_id"),
                    rs.getString("sku"), rs.getString("product_name"),
                    rs.getString("warehouse"),
                    qty, reserved, avail, status
                );
            }
        );
    }

    @PostMapping("/inventory/adjust")
    InventoryDto adjustStock(
        @RequestHeader("Authorization") String auth,
        @RequestBody AdjustStockRequest req
    ) {
        UserDto user = authService.require(auth);
        jdbc.update(
            "UPDATE inventory SET quantity = GREATEST(0, quantity + ?) WHERE product_id = ? AND warehouse_id = ?",
            req.quantityDelta(), req.productId(), req.warehouseId()
        );
        jdbc.update(
            "INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "WMS", "Stock adjusted",
            "User " + user.email() + " adjusted product #" + req.productId()
                + " by " + req.quantityDelta() + " units. Reason: " + req.reason(),
            Instant.now().toString()
        );
        return getInventory(auth).stream()
            .filter(x -> x.productId().equals(req.productId()))
            .findFirst()
            .orElseThrow();
    }

    // ── Orders ────────────────────────────────────────────────────────────────

    @GetMapping("/orders")
    List<OrderDto> getOrders(@RequestHeader("Authorization") String auth) {
        authService.require(auth);
        return jdbc.query(
            """
            SELECT o.*, c.company_name
            FROM orders o
            JOIN customers c ON c.id = o.customer_id
            ORDER BY o.id
            """,
            (rs, i) -> new OrderDto(
                rs.getLong("id"), rs.getString("order_number"),
                rs.getString("company_name"), rs.getString("status"),
                rs.getDouble("total_amount"), rs.getString("priority"),
                rs.getString("delivery_city"),
                List.of(rs.getString("items"))
            )
        );
    }

    @PatchMapping("/orders/{id}/status")
    OrderDto updateOrderStatus(
        @RequestHeader("Authorization") String auth,
        @PathVariable Long id,
        @RequestBody UpdateStatusRequest req
    ) {
        UserDto user = authService.require(auth);
        jdbc.update("UPDATE orders SET status = ? WHERE id = ?", req.status(), id);
        jdbc.update(
            "INSERT INTO activity (area,action,description,created_at) VALUES (?,?,?,?)",
            "ERP", "Order status changed",
            "User " + user.email() + " moved order #" + id + " to " + req.status(),
            Instant.now().toString()
        );
        return getOrders(auth).stream()
            .filter(o -> o.id().equals(id))
            .findFirst()
            .orElseThrow();
    }

    // ── Users ─────────────────────────────────────────────────────────────────

    @GetMapping("/users")
    List<UserDto> getUsers(@RequestHeader("Authorization") String auth) {
        UserDto user = authService.require(auth);
        if (!"ADMIN".equals(user.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required");
        }
        return jdbc.query(
            "SELECT id, full_name, email, role, department FROM app_users ORDER BY id",
            (rs, i) -> new UserDto(
                rs.getLong("id"), rs.getString("full_name"),
                rs.getString("email"), rs.getString("role"),
                rs.getString("department")
            )
        );
    }

    // ── Cloud / Network ───────────────────────────────────────────────────────

    @GetMapping("/network/instance")
    InstanceDto getInstance() throws Exception {
        return new InstanceDto(instanceId, InetAddress.getLocalHost().getHostName(), System.currentTimeMillis());
    }

    @GetMapping("/network/overview")
    NetworkOverview getNetworkOverview() {
        return new NetworkOverview(
            "Cloud network solution for ERP, CRM and WMS",
            "Wholesale clothing company migrates business systems from local servers to a secure cloud network.",
            List.of(
                new NetworkComponent("VPC",            "Network isolation",  "Creates a private logical cloud network for all business systems",          "Separates company resources from other cloud tenants"),
                new NetworkComponent("Public subnet",  "Entry layer",        "Hosts the Nginx web gateway and load balancer",                             "Only ports 80 and 443 should be publicly reachable"),
                new NetworkComponent("Private subnet", "Application layer",  "Runs ERP/CRM/WMS backend API instances",                                   "Not directly reachable from the internet"),
                new NetworkComponent("DB subnet",      "Data layer",         "Runs PostgreSQL for orders, customers and stock",                           "Database port must never be exposed publicly"),
                new NetworkComponent("Load Balancer",  "Performance",        "Distributes traffic between backend-a and backend-b using round-robin",    "Improves availability and enables horizontal scaling"),
                new NetworkComponent("VPN",            "Secure remote access","Connects head office and warehouses to cloud resources",                   "Encrypted tunnel protects business data in transit"),
                new NetworkComponent("NAT Gateway",    "Outbound access",    "Allows private services to pull updates without inbound exposure",          "Blocks all unsolicited inbound connections"),
                new NetworkComponent("DNS",            "Service discovery",  "Maps business domains to the cloud gateway IP",                            "Supports stable access and failover routing"),
                new NetworkComponent("Firewall",       "Protection",         "Allows only required ports and trusted source IP ranges",                  "Apply least-privilege rules; deny by default")
            ),
            List.of(
                "Keep PostgreSQL in an isolated private subnet",
                "Terminate TLS at the Nginx gateway with managed certificates",
                "Scale backend horizontally during seasonal sales peaks",
                "Set up monitoring: CPU, latency, error rate and throughput",
                "Require VPN for all staff accessing backend resources",
                "Add a CDN in front of the Nginx gateway for static assets",
                "Enable automated daily PostgreSQL snapshots to object storage",
                "Use a secrets manager (Vault/AWS SSM) instead of env variables"
            )
        );
    }

    // ── Utilities ─────────────────────────────────────────────────────────────

    private long query(String sql) {
        return Optional.ofNullable(jdbc.queryForObject(sql, Long.class)).orElse(0L);
    }

    private String str(Map<String, Object> map, String key) {
        return Objects.toString(map.get(key), "");
    }

    private double toDouble(Object value) {
        return value instanceof Number n ? n.doubleValue() : Double.parseDouble(value.toString());
    }

    private int toInt(Object value) {
        return value instanceof Number n ? n.intValue() : Integer.parseInt(value.toString());
    }
}
