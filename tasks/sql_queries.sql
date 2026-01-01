-- SQL Tasks: Queries based on Star Schema
-- 
-- Table Structure:
-- Fact_Sales: product_id(FK), store_id(FK), warehouse_id(FK), price, cost, date_sold, date_manufactured
-- dim_store: store_id(PK), store
-- dim_product: product_id(PK), product_name
-- dim_warehouse: warehouse_id(PK), warehouse


-- ============================================
-- Question 1: Given a warehouse name, query the top 10 most expensive products
-- ============================================

-- Method 1: Using JOIN
SELECT TOP 10
    p.product_name,
    s.price,
    w.warehouse,
    s.date_sold
FROM Fact_Sales s
INNER JOIN dim_product p ON s.product_id = p.product_id
INNER JOIN dim_warehouse w ON s.warehouse_id = w.warehouse_id
WHERE w.warehouse = 'Warehouse_Name'  -- Replace with actual warehouse name
ORDER BY s.price DESC;

-- Method 2: Using Subquery (SQL Server)
SELECT TOP 10
    p.product_name,
    s.price,
    w.warehouse,
    s.date_sold
FROM Fact_Sales s
INNER JOIN dim_product p ON s.product_id = p.product_id
INNER JOIN dim_warehouse w ON s.warehouse_id = w.warehouse_id
WHERE w.warehouse_id = (
    SELECT warehouse_id 
    FROM dim_warehouse 
    WHERE warehouse = 'Warehouse_Name'
)
ORDER BY s.price DESC;

-- Method 3: Using CTE (Common Table Expression) - clearer approach
WITH WarehouseSales AS (
    SELECT 
        s.product_id,
        s.price,
        s.date_sold,
        w.warehouse
    FROM Fact_Sales s
    INNER JOIN dim_warehouse w ON s.warehouse_id = w.warehouse_id
    WHERE w.warehouse = 'Warehouse_Name'
)
SELECT TOP 10
    p.product_name,
    ws.price,
    ws.warehouse,
    ws.date_sold
FROM WarehouseSales ws
INNER JOIN dim_product p ON ws.product_id = p.product_id
ORDER BY ws.price DESC;


-- ============================================
-- Question 2: Which store sells "blackboards" at the cheapest price
-- ============================================

-- Method 1: Direct query for the cheapest record
SELECT TOP 1
    st.store,
    s.price,
    s.date_sold
FROM Fact_Sales s
INNER JOIN dim_store st ON s.store_id = st.store_id
INNER JOIN dim_product p ON s.product_id = p.product_id
WHERE p.product_name = 'blackboards'
ORDER BY s.price ASC;

-- Method 2: Display all related information and prices
SELECT 
    st.store,
    s.price,
    s.cost,
    s.date_sold,
    (s.price - s.cost) AS profit_margin
FROM Fact_Sales s
INNER JOIN dim_store st ON s.store_id = st.store_id
INNER JOIN dim_product p ON s.product_id = p.product_id
WHERE p.product_name = 'blackboards'
ORDER BY s.price ASC;

-- Method 3: Find the cheapest price for each store, then find the globally cheapest
WITH StorePrices AS (
    SELECT 
        st.store,
        MIN(s.price) AS min_price
    FROM Fact_Sales s
    INNER JOIN dim_store st ON s.store_id = st.store_id
    INNER JOIN dim_product p ON s.product_id = p.product_id
    WHERE p.product_name = 'blackboards'
    GROUP BY st.store
)
SELECT TOP 1
    store,
    min_price AS cheapest_price
FROM StorePrices
ORDER BY min_price ASC;


-- ============================================
-- Question 3: How to modify schema to add address information
-- ============================================

-- Option 1: Add address fields to dim_store table (Recommended)
-- Since address is an attribute of the store, it should be in the dimension table

ALTER TABLE dim_store
ADD address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    country VARCHAR(50) DEFAULT 'USA';

-- Add indexes to optimize location-based queries
CREATE INDEX idx_store_city ON dim_store(city);
CREATE INDEX idx_store_state ON dim_store(state);

-- Option 2: Add address fields to dim_warehouse table
ALTER TABLE dim_warehouse
ADD address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    country VARCHAR(50) DEFAULT 'USA';

-- Option 3: Create a new address dimension table (more normalized approach)
-- Suitable for cases where address information may be shared by multiple entities

CREATE TABLE dim_address (
    address_id INT PRIMARY KEY IDENTITY(1,1),
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(50) NOT NULL,
    zip_code VARCHAR(20) NOT NULL,
    country VARCHAR(50) DEFAULT 'USA',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    created_at DATETIME DEFAULT GETDATE(),
    updated_at DATETIME DEFAULT GETDATE()
);

-- Add address_id foreign key to dim_store
ALTER TABLE dim_store
ADD address_id INT,
    FOREIGN KEY (address_id) REFERENCES dim_address(address_id);

-- Add address_id foreign key to dim_warehouse
ALTER TABLE dim_warehouse
ADD address_id INT,
    FOREIGN KEY (address_id) REFERENCES dim_address(address_id);

-- Add indexes
CREATE INDEX idx_address_city_state ON dim_address(city, state);
CREATE INDEX idx_address_zip ON dim_address(zip_code);


-- ============================================
-- Additional Query Examples: Using the newly added address information
-- ============================================

-- Query all store sales in a specific city
SELECT 
    st.store,
    st.address,
    st.city,
    SUM(s.price) AS total_sales,
    COUNT(*) AS transaction_count
FROM Fact_Sales s
INNER JOIN dim_store st ON s.store_id = st.store_id
WHERE st.city = 'San Diego'
GROUP BY st.store_id, st.store, st.address, st.city
ORDER BY total_sales DESC;

-- Query warehouse inventory in a specific state (if Fact_Sales contains inventory info)
-- Assuming inventory field has been added
SELECT 
    w.warehouse,
    w.city,
    w.state,
    COUNT(DISTINCT s.product_id) AS unique_products,
    SUM(s.price) AS total_value
FROM Fact_Sales s
INNER JOIN dim_warehouse w ON s.warehouse_id = w.warehouse_id
WHERE w.state = 'California'
GROUP BY w.warehouse_id, w.warehouse, w.city, w.state;
