# Local task CLI

```sh
echo "This installation command should not appear in the project summary."
```

A Python command-line tool records tasks and notes in a local SQLite database.
Users can filter completed tasks and export the resulting task list to CSV.

## Design

Unit tests use temporary databases and can run without a network connection.
