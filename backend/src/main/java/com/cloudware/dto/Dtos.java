package com.cloudware.dto;

import java.util.List;
import java.util.Map;

/**
 * All DTOs in one file for clarity in a single-module project.
 * In a larger project these would be separate classes.
 */
public class Dtos {

    public record LoginRequest(String email, String password) {}
    public record LoginResponse(String token, UserDto user) {}

    public record UserDto(Long id, String fullName, String email, String role, String department) {}

    public record ProductDto(
        Long id, String sku, String name, String category,
        String sizeRange, String season, double wholesalePrice, int minimumStock
    ) {}

    public record CustomerDto(
        Long id, String companyName, String contactPerson,
        String email, String phone, String city,
        String segment, double creditLimit
    ) {}

    public record WarehouseDto(
        Long id, String name, String code, String city,
        String address, boolean active, int capacityUnits
    ) {}

    public record InventoryDto(
        Long id, Long productId, String sku, String productName,
        String warehouse, int quantity, int reservedQuantity,
        int availableQuantity, String stockStatus
    ) {}

    public record AdjustStockRequest(
        Long productId, Long warehouseId, int quantityDelta, String reason
    ) {}

    public record OrderDto(
        Long id, String orderNumber, String customerName,
        String status, double totalAmount, String priority,
        String deliveryCity, List<String> items
    ) {}

    public record UpdateStatusRequest(String status) {}

    public record ActivityDto(
        String area, String action, String description, String createdAt
    ) {}

    public record DashboardDto(
        long totalOrders, long activeOrders, long customers, long products,
        int totalStock, double revenue, String instanceId,
        List<ActivityDto> latestActivities, Map<String, Long> ordersByStatus
    ) {}

    public record InstanceDto(String instanceId, String hostname, long timestamp) {}

    public record NetworkComponent(String name, String type, String purpose, String securityNote) {}

    public record NetworkOverview(
        String title, String scenario,
        List<NetworkComponent> components, List<String> recommendations
    ) {}
}
