using System;
using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace backend.Tests.Integration;

public class TestAuthHelper
{
    public static string CreateToken(
        WebApplicationFactory<Program> factory,
        int userId = 1,
        string username = "test_user",
        string role = "User"
    )
    {
        var config = factory.Services.GetRequiredService<IConfiguration>();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:SigningKey"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Name, username),
            new Claim(ClaimTypes.Role, role)
        };

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(30),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public static string CreateAdminToken(
        WebApplicationFactory<Program> factory,
        int userId = 1,
        string username = "admin_user")
        => CreateToken(factory, userId, username, "Admin");

    public static HttpClient CreateAuthorizedClient(
        WebApplicationFactory<Program> factory,
        int userId = 1,
        string role = "User",
        string username = "test_user"
    )
    {
        var client = factory.CreateClient();
        var token = CreateToken(factory, userId, username, role);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    public static HttpClient CreateAdminClient(
        WebApplicationFactory<Program> factory,
        int userId = 1,
        string username = "admin_user")
        => CreateAuthorizedClient(factory, userId, "Admin", username);
}
