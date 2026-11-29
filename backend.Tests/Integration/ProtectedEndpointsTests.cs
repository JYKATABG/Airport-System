using System;
using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace backend.Tests.Integration;

public class ProtectedEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;
    private const string Route = ApiRoutes.Aircraft;
    public ProtectedEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetAircraft_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetAircraft_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetAircraft_WithAdminRole_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
