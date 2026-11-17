USE JSNU_LostFound;
GO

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
