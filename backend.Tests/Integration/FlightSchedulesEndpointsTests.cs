using System;
using Microsoft.AspNetCore.Mvc.Testing;

namespace backend.Tests.Integration;

[Collection("Database")]
public class FlightSchedulesEndpointsTests : IAsyncLifetime
{

    private readonly CustomWebApplicationFactory _factory;

    public FlightSchedulesEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    public async Task InitializeAsync()
    {
        await _factory.ResetDatabaseAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]


    public async Task GetFlightSchedules_WithoutToken_ReturnsUnauthorized()
    {

    }
}
