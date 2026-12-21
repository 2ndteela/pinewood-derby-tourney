using Derby.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Derby")
    ?? throw new InvalidOperationException("ConnectionStrings:Derby is not set.");
var dataSource = new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder(connectionString).DataSource;
var dataDir = Path.GetDirectoryName(Path.GetFullPath(dataSource, builder.Environment.ContentRootPath));
if (!string.IsNullOrEmpty(dataDir)) Directory.CreateDirectory(dataDir);

builder.Services.AddDbContext<DerbyDbContext>(o => o.UseSqlite(connectionString));
builder.Services.AddOpenApi();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<DerbyDbContext>();
    db.Database.Migrate();
    // WAL keeps the file consistent if the laptop dies mid-write
    db.Database.ExecuteSqlRaw("PRAGMA journal_mode=WAL;");
}

if (app.Environment.IsDevelopment()) app.MapOpenApi();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

// Production: the built client is copied to wwwroot and served from here
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.Run();
