# API Versioning — Node.js

## Objective

The purpose of this implementation is to understand how APIs evolve without breaking existing clients and how multiple API versions can coexist while sharing the same business logic and database.

## 1. `server.js` — URL-Based API Versioning

I implemented two versions of the same API using the native Node.js HTTP module.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/v1/tickets` | Returns the original response structure |
| GET | `/api/v2/tickets` | Returns the updated response structure with metadata |

Both versions retrieve data from the same service layer but use different serializers to construct their responses.

## 2. `database.js` and `service.js` — Shared Business Logic

The database layer stores ticket information, while the service layer retrieves data and handles business logic.

Both API versions use the same service and database layers, avoiding unnecessary duplication of business logic.

```text
       Incoming Request
              |
       Version-Based Routing
         /            \
       V1              V2
        |              |
        +--------------+
               |
         Shared Service
               |
           Database
```

## 3. `serializers/v1.js` and `serializers/v2.js`

A serializer converts internal application data into the response structure expected by an API consumer.

### V1 Response

```json
[
    {
        "id": "123",
        "title": "Payment Failed",
        "status": "OPEN",
        "reporterName": "Santhosh",
        "priority": "HIGH"
    }
]
```

### V2 Response

```json
{
    "data": [
        {
            "id": "123",
            "title": "Payment Failed",
            "status": "OPEN",
            "reporter": {
                "name": "Santhosh"
            },
            "priority": "HIGH"
        }
    ],
    "meta": {
        "total": 1
    }
}
```

The above responses are illustrative examples containing one ticket.

V2 introduces a nested reporter object, a response envelope and additional metadata without modifying the V1 response contract.

## 4. `old_client.js` and `new_client.js` — Backward Compatibility

**Backward compatibility:** A newer server implementation continues to support the contracts expected by existing clients.

The old client expects `ticket.reporterName`, whereas the new client expects `ticket.reporter.name` and `result.meta.total`.

Directly replacing the V1 response structure with V2 would break the existing client.

By maintaining separate API versions and serializers, both clients can continue working without requiring changes to the shared business logic.

## 5. API Deprecation and Retirement

API deprecation is the process of notifying consumers that an API version is being phased out and will eventually become unavailable.

API retirement is the actual discontinuation of that version.

An older API version should not be immediately removed after introducing a newer version.

| Stage | Description |
| --- | --- |
| Introduce V2 | Both API versions remain available. |
| Deprecate V1 | Notify existing consumers that V1 is being phased out. |
| Migration period | Provide migration documentation and monitor V1 usage. |
| Sunset V1 | Retire the older version on the communicated date. |

HTTP headers such as `Deprecation` and `Sunset` can be used to communicate deprecation and retirement information to API consumers.

These are lifecycle management concepts; actual deprecation headers and retirement mechanisms are not implemented in this experiment.


## Conclusion

Through this implementation, I understood that API versioning does not necessarily require duplicating the entire backend.

Different API versions can share the same business logic and database while maintaining independent response contracts through serializers.

This allows backend applications to evolve without unnecessarily breaking existing consumers.