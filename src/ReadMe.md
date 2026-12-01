to run npm run dev.

## Physics graph view

The graph now behaves like Obsidian's graph view: linked nodes pull together,
all nodes repel, and the graph settles into a readable layout. It is active by
default. Use the `◌` button in the toolbar to pause or resume the simulation;
you can still drag any node to guide the layout.

## JSON export

The `E` toolbar button downloads `knowledge-canvas-export.json`. The format
contains only the domain data required by the backend; canvas positions and
drawings are intentionally excluded.

```json
{
  "format": "knowledge-canvas",
  "version": 1,
  "words": [
    {
      "word": "Spring Boot",
      "tags": ["backend", "java"],
      "description": "Java application framework",
      "connections": ["H2"]
    },
    {
      "word": "H2",
      "tags": ["database"],
      "description": "In-memory database",
      "connections": ["Spring Boot"]
    }
  ]
}
```

`word` is unique in the editor, and connections are undirected. Each word
therefore lists the words it connects to. Tags remain embedded as `tags` on
each word because the app has no standalone tag metadata to export.
