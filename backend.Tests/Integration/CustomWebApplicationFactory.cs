using backend.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string TestSigningKey =
        "3FSdCSW9ymPONo6J612C5sy8YeBSKouC8cVYahr8yzIJjnUAd6fOVxPmXVCk3Ea4Mt1gMsudDMEsDe4OSEPetcpc2fV0XjTp";

    private string? _testConnectionString;
    private NpgsqlConnection? _dbConnection;

    static CustomWebApplicationFactory()
    {
        Environment.SetEnvironmentVariable("Jwt__SigningKey", TestSigningKey);
    }

    private string GetTestConnectionString(IConfiguration configuration)
    {
        _testConnectionString ??= configuration.GetConnectionString("TestDb")
            ?? throw new InvalidOperationException(
                "Missing 'ConnectionStrings:TestDb' in user secrets or environment variables.");

        return _testConnectionString;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, configBuilder) =>
    {
        configBuilder.AddUserSecrets(typeof(CustomWebApplicationFactory).Assembly, optional: true);
        configBuilder.AddUserSecrets<Program>(optional: true);
        configBuilder.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:SigningKey"] = "3FSdCSW9ymPONo6J612C5sy8YeBSKouC8cVYahr8yzIJjnUAd6fOVxPmXVCk3Ea4Mt1gMsudDMEsDe4OSEPetcpc2fV0XjTp"
        });
    });

        builder.ConfigureServices(services =>
        {
            using var tempProvider = services.BuildServiceProvider();
            var configuration = tempProvider.GetRequiredService<IConfiguration>();
            var connectionString = GetTestConnectionString(configuration);

            var dbContextDescriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>));

            if (dbContextDescriptor is not null)
            {
                services.Remove(dbContextDescriptor);
            }

            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseNpgsql(connectionString);
            });
        });
    }

    public async Task InitializeAsync()
    {
        using var scope = Services.CreateScope();
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var connectionString = GetTestConnectionString(configuration);

        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Database.EnsureDeletedAsync();
        await db.Database.MigrateAsync();

        _dbConnection = new NpgsqlConnection(connectionString);
        await _dbConnection.OpenAsync();
    }

    public async Task ResetDatabaseAsync()
    {
        var connectionString = _testConnectionString
            ?? throw new InvalidOperationException("Test connection string is not initialized.");

        _dbConnection ??= new NpgsqlConnection(connectionString);
        if (_dbConnection.State != System.Data.ConnectionState.Open)
        {
            await _dbConnection.OpenAsync();
        }

        const string sql = """
            TRUNCATE TABLE
                "Tickets",
                "MaintenanceLogs",
                "FlightSchedules",
                "Aircrafts",
                "Users"
            RESTART IDENTITY CASCADE;
            """;

        await using var cmd = new NpgsqlCommand(sql, _dbConnection);
        await cmd.ExecuteNonQueryAsync();
    }

    public new async Task DisposeAsync()
    {
        if (_dbConnection is not null)
        {
            await _dbConnection.DisposeAsync();
        }

        await base.DisposeAsync();
    }
}