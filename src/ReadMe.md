to run npm run dev.

## Physics graph view

Connected nodes push apart below `minDistance` and pull together above
`maxDistance`. All nodes also repel when their shapes overlap, regardless of
connections. Between those limits there is no connection spacing force. Configure the limits in
`src/engine/ForceSimulation.js` in world units, keeping the minimum below the
maximum. They are force boundaries, not strict constraints: momentum, larger
graphs, and dragging can exceed them. Nodes sharing an explicit tag gently pull
together when farther apart than `groupDistance`; `groupStrength` controls that
pull. Untagged nodes do not attract each other as a group. Nodes with multiple
tags can link their groups together, so competing forces may spread them out.
Each tag is shown as one outline around its members.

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
