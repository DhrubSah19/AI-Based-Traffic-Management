class PriorityQueue {
  constructor() {
    this.items = [];
  }
  enqueue(element, priority) {
    const qElement = { element, priority };
    let added = false;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].priority > qElement.priority) {
        this.items.splice(i, 0, qElement);
        added = true;
        break;
      }
    }
    if (!added) {
      this.items.push(qElement);
    }
  }
  dequeue() {
    if (this.isEmpty()) return "Underflow";
    return this.items.shift();
  }
  isEmpty() {
    return this.items.length === 0;
  }
}

class Graph {
  constructor() {
    this.nodes = new Map();
  }

  addNode(id, lat, lng) {
    this.nodes.set(id, { lat, lng, edges: [] });
  }

  addEdge(id1, id2, weight) {
    if (this.nodes.has(id1) && this.nodes.has(id2)) {
      this.nodes.get(id1).edges.push({ node: id2, weight });
      this.nodes.get(id2).edges.push({ node: id1, weight });
    }
  }

  // Dijkstra's Algorithm factoring in live congestion
  findShortestPath(startId, endId, congestionData = {}) {
    const distances = new Map();
    const previous = new Map();
    const pq = new PriorityQueue();

    for (let [id, node] of this.nodes) {
      distances.set(id, Infinity);
      previous.set(id, null);
    }
    
    distances.set(startId, 0);
    pq.enqueue(startId, 0);

    while (!pq.isEmpty()) {
      let currentId = pq.dequeue().element;

      if (currentId === endId) {
        let path = [];
        let curr = endId;
        while (curr) {
          path.push(curr);
          curr = previous.get(curr);
        }
        return path.reverse();
      }

      const currentNode = this.nodes.get(currentId);
      
      for (let edge of currentNode.edges) {
        let neighborId = edge.node;
        // Congestion acts as a multiplier to the base weight (distance). 
        // 0 congestion = 1x multiplier, 100 congestion = 3x multiplier
        let congestionLevel = congestionData[neighborId] || 0;
        let congestionMultiplier = 1 + (congestionLevel / 50); 
        
        let alt = distances.get(currentId) + (edge.weight * congestionMultiplier);
        
        if (alt < distances.get(neighborId)) {
          distances.set(neighborId, alt);
          previous.set(neighborId, currentId);
          pq.enqueue(neighborId, alt);
        }
      }
    }
    return []; // No path found
  }
}

module.exports = { Graph };
