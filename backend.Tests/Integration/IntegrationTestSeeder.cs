using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests.Integration;

public static class IntegrationTestSeeder
{
    public static async Task<int> EnsureUserExistsAsync(
        CustomWebApplicationFactory factory,
        int userId = 1,
        string role = "Admin")
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        var existingUser = await db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (existingUser is not null)
        {
            return existingUser.Id;
        }

        var user = new User
        {
            Id = userId,
            Username = $"testuser_{userId}",
            Email = $"testuser_{userId}@example.com",
            PasswordHash = "hashed_password_for_tests",
            Role = role
        };

        db.Users.Add(user);
        await db.SaveChangesAsync();

        return user.Id;
    }
}