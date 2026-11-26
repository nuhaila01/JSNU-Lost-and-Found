/*
  Optional cleanup for the current JSNU Lost & Found application.

  The current application code does not implement comments, notifications,
  or post image upload. This script removes only the optional tables listed
  below, and only when every existing table is empty. If any table contains
  rows, the transaction is rolled back and no table is dropped.

  Run in SSMS after selecting JSNU_LostFound. Back up the database first.
*/
USE JSNU_LostFound;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Targets TABLE (TableName SYSNAME PRIMARY KEY);
INSERT INTO @Targets (TableName)
VALUES (N'comments'), (N'notifications'), (N'post_images');

DECLARE @TableName SYSNAME;
DECLARE @ObjectId INT;
DECLARE @RowCount BIGINT;
DECLARE @Sql NVARCHAR(MAX);
DECLARE @ConstraintName SYSNAME;
DECLARE @ParentTable SYSNAME;
DECLARE @ForeignKeyObjectId INT;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE target_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT TableName FROM @Targets;

    OPEN target_cursor;
    FETCH NEXT FROM target_cursor INTO @TableName;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @ObjectId = OBJECT_ID(N'dbo.' + QUOTENAME(@TableName), N'U');

        IF @ObjectId IS NOT NULL
        BEGIN
            SET @Sql = N'SELECT @Count = COUNT_BIG(*) FROM dbo.' + QUOTENAME(@TableName) + N';';
            SET @RowCount = 0;
            EXEC sys.sp_executesql @Sql, N'@Count BIGINT OUTPUT', @Count = @RowCount OUTPUT;

            IF @RowCount > 0
            BEGIN
                DECLARE @AbortMessage NVARCHAR(2048) =
                    N'Cleanup cancelled: dbo.' + @TableName + N' contains '
                    + CONVERT(NVARCHAR(30), @RowCount)
                    + N' row(s). Back up or migrate this data before dropping tables.';
                THROW 51001, @AbortMessage, 1;
            END;
        END;

        FETCH NEXT FROM target_cursor INTO @TableName;
    END;

    CLOSE target_cursor;
    DEALLOCATE target_cursor;

    /* Drop foreign keys that reference a target table, including incoming FKs. */
    DECLARE fk_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT fk.object_id,
               OBJECT_NAME(fk.parent_object_id),
               fk.name
        FROM sys.foreign_keys AS fk
        WHERE fk.parent_object_id IN (
                  SELECT OBJECT_ID(N'dbo.' + QUOTENAME(TableName), N'U')
                  FROM @Targets
              )
           OR fk.referenced_object_id IN (
                  SELECT OBJECT_ID(N'dbo.' + QUOTENAME(TableName), N'U')
                  FROM @Targets
              );

    OPEN fk_cursor;
    FETCH NEXT FROM fk_cursor INTO @ForeignKeyObjectId, @ParentTable, @ConstraintName;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @Sql = N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(@ForeignKeyObjectId))
                 + N'.' + QUOTENAME(@ParentTable)
                 + N' DROP CONSTRAINT ' + QUOTENAME(@ConstraintName) + N';';
        EXEC sys.sp_executesql @Sql;
        FETCH NEXT FROM fk_cursor INTO @ForeignKeyObjectId, @ParentTable, @ConstraintName;
    END;

    CLOSE fk_cursor;
    DEALLOCATE fk_cursor;

    DECLARE drop_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT TableName FROM @Targets;

    OPEN drop_cursor;
    FETCH NEXT FROM drop_cursor INTO @TableName;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        IF OBJECT_ID(N'dbo.' + QUOTENAME(@TableName), N'U') IS NOT NULL
        BEGIN
            SET @Sql = N'DROP TABLE dbo.' + QUOTENAME(@TableName) + N';';
            EXEC sys.sp_executesql @Sql;
            PRINT N'Dropped empty table dbo.' + @TableName;
        END
        ELSE
        BEGIN
            PRINT N'Table dbo.' + @TableName + N' does not exist; skipped.';
        END;

        FETCH NEXT FROM drop_cursor INTO @TableName;
    END;

    CLOSE drop_cursor;
    DEALLOCATE drop_cursor;

    COMMIT TRANSACTION;
    PRINT N'Optional-table cleanup completed.';
END TRY
BEGIN CATCH
    IF CURSOR_STATUS('local', 'target_cursor') > -1
    BEGIN
        CLOSE target_cursor;
        DEALLOCATE target_cursor;
    END;
    IF CURSOR_STATUS('local', 'fk_cursor') > -1
    BEGIN
        CLOSE fk_cursor;
        DEALLOCATE fk_cursor;
    END;
    IF CURSOR_STATUS('local', 'drop_cursor') > -1
    BEGIN
        CLOSE drop_cursor;
        DEALLOCATE drop_cursor;
    END;

    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
