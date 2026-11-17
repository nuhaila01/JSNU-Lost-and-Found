/*
  Optional: run this after registering your own account.
  Replace the student ID below with the exact account you registered.
*/
USE JSNU_LostFound;
GO

DECLARE @StudentId NVARCHAR(30) = N'REPLACE_WITH_YOUR_STUDENT_ID';

UPDATE dbo.users
SET role = N'ADMIN',
    updated_at = SYSDATETIME()
WHERE student_id = @StudentId;

IF @@ROWCOUNT = 0
    PRINT 'No user found. Register this student ID first.';
ELSE
    PRINT 'Account role updated to ADMIN. Log out and log in again.';
GO
