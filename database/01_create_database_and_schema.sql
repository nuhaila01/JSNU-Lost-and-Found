/*
  JSNU Lost & Found Forum
  Run this script in SQL Server Management Studio (SSMS).
  It creates a clean database and the tables required by this project.
*/
IF DB_ID(N'JSNU_LostFound') IS NULL
BEGIN
    CREATE DATABASE JSNU_LostFound;
END;
GO

USE JSNU_LostFound;
GO

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.users (
        user_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        student_id NVARCHAR(30) NOT NULL,
        password_hash NVARCHAR(255) NOT NULL,
        full_name NVARCHAR(100) NOT NULL,
        email NVARCHAR(150) NULL,
        role NVARCHAR(20) NOT NULL CONSTRAINT DF_users_role DEFAULT N'STUDENT',
        account_status NVARCHAR(20) NOT NULL CONSTRAINT DF_users_status DEFAULT N'ACTIVE',
        created_at DATETIME2 NOT NULL CONSTRAINT DF_users_created DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_users_updated DEFAULT SYSDATETIME(),
        CONSTRAINT UQ_users_student_id UNIQUE (student_id)
    );
END;
GO

/* Optional email addresses must allow multiple NULL values. Remove a
   legacy single-column UNIQUE constraint and replace it with a filtered index. */
DECLARE @EmailUniqueConstraint SYSNAME;
SELECT @EmailUniqueConstraint = kc.name
FROM sys.key_constraints AS kc
JOIN sys.index_columns AS ic
  ON ic.object_id = kc.parent_object_id
 AND ic.index_id = kc.unique_index_id
JOIN sys.columns AS col
  ON col.object_id = ic.object_id
 AND col.column_id = ic.column_id
WHERE kc.parent_object_id = OBJECT_ID(N'dbo.users')
  AND kc.type = N'UQ'
GROUP BY kc.name
HAVING COUNT(*) = 1 AND MAX(col.name) = N'email';

IF @EmailUniqueConstraint IS NOT NULL
BEGIN
    EXEC(N'ALTER TABLE dbo.users DROP CONSTRAINT ' + QUOTENAME(@EmailUniqueConstraint));
END;
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_users_email_not_null'
      AND object_id = OBJECT_ID(N'dbo.users')
)
BEGIN
    CREATE UNIQUE INDEX UX_users_email_not_null
        ON dbo.users(email) WHERE email IS NOT NULL;
END;
GO

IF OBJECT_ID(N'dbo.categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.categories (
        category_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        category_name NVARCHAR(50) NOT NULL,
        description NVARCHAR(255) NULL,
        is_active BIT NOT NULL CONSTRAINT DF_categories_active DEFAULT 1,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_categories_created DEFAULT SYSDATETIME(),
        CONSTRAINT UQ_categories_name UNIQUE (category_name)
    );
END;
GO

IF OBJECT_ID(N'dbo.posts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.posts (
        post_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        user_id BIGINT NOT NULL,
        category_id INT NOT NULL,
        post_type NVARCHAR(10) NOT NULL,
        title NVARCHAR(150) NOT NULL,
        description NVARCHAR(MAX) NOT NULL,
        location NVARCHAR(200) NULL,
        event_date DATE NULL,
        contact_method NVARCHAR(30) NULL,
        contact_information NVARCHAR(255) NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_posts_status DEFAULT N'ACTIVE',
        resolved_at DATETIME2 NULL,
        resolved_by BIGINT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_posts_created DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_posts_updated DEFAULT SYSDATETIME(),
        CONSTRAINT FK_posts_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_posts_categories FOREIGN KEY (category_id) REFERENCES dbo.categories(category_id),
        CONSTRAINT FK_posts_resolved_by FOREIGN KEY (resolved_by) REFERENCES dbo.users(user_id),
        CONSTRAINT CK_posts_type CHECK (post_type IN (N'LOST', N'FOUND')),
        CONSTRAINT CK_posts_status CHECK (status IN (N'ACTIVE', N'RESOLVED', N'ARCHIVED'))
    );
END;
GO

/* Safe migrations for an existing version of this database. */
IF COL_LENGTH('dbo.posts', 'location') IS NOT NULL
BEGIN
    ALTER TABLE dbo.posts ALTER COLUMN location NVARCHAR(200) NULL;
END;
GO

IF COL_LENGTH('dbo.posts', 'contact_method') IS NULL
BEGIN
    ALTER TABLE dbo.posts ADD contact_method NVARCHAR(30) NULL;
END;
GO

IF COL_LENGTH('dbo.posts', 'contact_information') IS NULL
BEGIN
    ALTER TABLE dbo.posts ADD contact_information NVARCHAR(255) NULL;
END;
GO

/* Insert the standard categories only when they do not already exist. */
MERGE dbo.categories AS target
USING (VALUES
    (N'Electronics', N'Phones, computers and electronic devices'),
    (N'Wallets & Money', N'Wallets, cash and bank cards'),
    (N'Documents', N'IDs, passports and important documents'),
    (N'Bags', N'Backpacks, handbags and luggage'),
    (N'Keys', N'Keys and keychains'),
    (N'Clothing', N'Clothes, jackets and uniforms'),
    (N'Accessories', N'Glasses, watches and personal accessories'),
    (N'Books & Study Materials', N'Books, notes and stationery'),
    (N'Other', N'Other belongings')
) AS source(category_name, description)
ON target.category_name = source.category_name
WHEN NOT MATCHED THEN
    INSERT (category_name, description, is_active)
    VALUES (source.category_name, source.description, 1);
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_posts_status_created_at'
      AND object_id = OBJECT_ID(N'dbo.posts')
)
BEGIN
    CREATE INDEX IX_posts_status_created_at
        ON dbo.posts(status, created_at DESC);
END;
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_posts_user_id'
      AND object_id = OBJECT_ID(N'dbo.posts')
)
BEGIN
    CREATE INDEX IX_posts_user_id ON dbo.posts(user_id);
END;
GO

PRINT 'JSNU_LostFound database and schema are ready.';


-- Reports table for administrator review

IF OBJECT_ID(N'dbo.reports', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.reports (
        report_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        post_id BIGINT NOT NULL,
        reporter_user_id BIGINT NOT NULL,
        reason NVARCHAR(80) NOT NULL,
        details NVARCHAR(1000) NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_reports_status DEFAULT N'PENDING',
        created_at DATETIME2 NOT NULL CONSTRAINT DF_reports_created DEFAULT SYSDATETIME(),
        reviewed_at DATETIME2 NULL,
        reviewed_by BIGINT NULL,
        CONSTRAINT FK_reports_posts FOREIGN KEY (post_id) REFERENCES dbo.posts(post_id),
        CONSTRAINT FK_reports_reporter FOREIGN KEY (reporter_user_id) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_reports_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES dbo.users(user_id),
        CONSTRAINT CK_reports_status CHECK (status IN (N'PENDING', N'REVIEWED', N'DISMISSED'))
    );
    CREATE INDEX IX_reports_status_created ON dbo.reports(status, created_at DESC);
END;
GO
