using StackExchange.Redis;

public class RedisService
{
    private readonly ConnectionMultiplexer _redisConnection;

    public RedisService(string connectionString)
    {
        // Povezivanje sa Redis serverom koristeći connection string
        _redisConnection = ConnectionMultiplexer.Connect(connectionString);
    }

    // Metoda za dobijanje baze podataka
    public IDatabase GetDatabase()
    {
        return _redisConnection.GetDatabase();
    }

    // Metoda za dobijanje Redis servera (za administraciju ako je potrebno)
    public IServer GetServer(string host, int port)
    {
        return _redisConnection.GetServer(host, port);
    }

    // Metoda za proveru statusa konekcije
    public bool IsConnected()
    {
        return _redisConnection.IsConnected;
    }
    //da generisme kljuc
    public async Task<long> GenerateIncrementalId(string key)
    {
        var db = GetDatabase();
        return await db.StringIncrementAsync(key);
    }
}
