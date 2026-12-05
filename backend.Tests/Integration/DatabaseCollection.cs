using System;

namespace backend.Tests.Integration;

[CollectionDefinition("Database")]
public class DatabaseCollection : ICollectionFixture<CustomWebApplicationFactory>
{

}
