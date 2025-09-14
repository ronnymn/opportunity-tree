import React, { useState, useEffect } from "react";
import ReactFlow, {
  ReactFlowProvider,
  addEdge,
  applyNodeChanges,
  MiniMap,
  Controls,
  Background,
  Handle,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";
import { v4 as uuidv4 } from "uuid";

const typeColors = {
  outcome: "#3b82f6",
  opportunity: "#f97316",
  solution: "#10b981",
  experiment: "#eab308",
};

const typeShapes = {
  outcome: "50%",
  opportunity: "0",
  solution: "8px",
  experiment: "0",
};

const typeIcons = {
  outcome: "🎯",
  opportunity: "🔍",
  solution: "💡",
  experiment: "🧪",
};

function CustomNode({ data, selected }) {
  const { type, title } = data.meta;

  const shapeStyle = {
    border: `2px solid ${typeColors[type]}`,
    backgroundColor: `${typeColors[type]}22`,
    padding: "8px",
    borderRadius: typeShapes[type] || "0",
    textAlign: "center",
    minWidth: "100px",
    fontSize: "14px",
    fontWeight: "500",
    boxShadow: selected ? "0 0 10px 2px rgba(59,130,246,0.8)" : "none",
  cursor: "grab",
  };

  const isDiamond = type === "experiment";
  const icon = typeIcons[type] || "";

  return (
    <div
      style={{
        ...shapeStyle,
        transform: isDiamond ? "rotate(45deg)" : "none",
      }}
    >
      <Handle type="target" position="top" />
      <div style={{ transform: isDiamond ? "rotate(-45deg)" : "none" }}>
        <div className="text-lg">{icon}</div>
        <strong>[{type}]</strong>
        <div>{title}</div>
      </div>
      <Handle type="source" position="bottom" />
    </div>
  );
}

function createNode(type, position = { x: 0, y: 0 }, title = "New Node", description = "") {
  return {
    id: uuidv4(),
    type: "custom",
  data: { label: `[${type}] ${title}`, meta: { type, title, description } },
    position,
  draggable: true,
  };
}

function Btn({ children, onClick, variant = "primary", style = {}, title }) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "8px 10px",
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
    fontSize: 14,
    gap: 8,
  transition: "background 160ms ease, transform 120ms ease, box-shadow 160ms ease",
  };

  const variants = {
  primary: { background: "#eef2ff", color: "#1e293b", boxShadow: "none", border: "1px solid #e6e9ff" },
  success: { background: "#ecfdf5", color: "#065f46", border: "1px solid #d1fae5" },
  danger: { background: "#fff1f2", color: "#7f1d1d", border: "1px solid #fee2e2" },
  warn: { background: "#fff7ed", color: "#92400e", border: "1px solid #ffedd5" },
  neutral: { background: "#f8fafc", color: "#111827", border: "1px solid #eef2f7" },
  ghost: { background: "transparent", color: "#374151", border: "1px solid transparent" },
  };

  return (
    <button
      onClick={onClick}
      title={title}
      style={{ ...base, ...(variants[variant] || variants.primary), ...style }}
      onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-1px)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "none")}
      onFocus={(e) => (e.currentTarget.style.boxShadow = "0 6px 18px rgba(16,24,40,0.06)")}
      onBlur={(e) => (e.currentTarget.style.boxShadow = "none")}
    >
      {children}
    </button>
  );
}

function FlowWrapper({ nodes, edges, setNodes, setEdges, selectedNodes, setSelectedNodes, searchTerm, onNodeDragStop }) {
  const nodeTypes = React.useMemo(() => ({ custom: CustomNode }), []);
  const reactFlowInstance = useReactFlow();

  const onConnect = React.useCallback((params) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  const onNodesChange = React.useCallback((changes) => {
  console.log("FlowWrapper.onNodesChange", changes);
    // apply position/select changes to the nodes array
    const updated = applyNodeChanges(changes, nodes);
    setNodes(updated);

    // update selectedNodes in parent
    const selected = updated.filter((n) => n.selected);
    setSelectedNodes(selected);
  }, [nodes, setNodes, setSelectedNodes]);

  const [isDragging, setIsDragging] = React.useState(false);
  // timestamp of the last drag stop; used to ignore click events that fire just after dragging
  const lastDragRef = React.useRef(0);

  const onNodeClick = React.useCallback((_, node) => {
    // ignore clicks that happen during dragging
  if (isDragging) return;
  // also ignore clicks that happen immediately after a drag stop (mouseup can trigger a click)
  if (Date.now() - lastDragRef.current < 250) return;
    console.log("FlowWrapper.onNodeClick", node?.id, "selected?", node?.selected, "isDragging", isDragging, "lastDragAgo", Date.now()-lastDragRef.current);
    setSelectedNodes([node]);
  }, [isDragging, setSelectedNodes]);

  const onPaneClick = React.useCallback(() => setSelectedNodes([]), [setSelectedNodes]);

  const onNodeDragStart = React.useCallback(() => {
    console.log("FlowWrapper.onNodeDragStart", Date.now());
    setIsDragging(true);
  }, []);

  const onNodeDrag = React.useCallback((event, node) => {
    console.log("FlowWrapper.onNodeDrag", node?.id, { x: node?.position?.x, y: node?.position?.y });
  }, []);

  const onNodeDragEnd = React.useCallback((event, node) => {
    setIsDragging(false);
    // record when dragging stopped so we can ignore the immediate click event that follows
    lastDragRef.current = Date.now();
    console.log("FlowWrapper.onNodeDragStop", node?.id, "at", node?.position, Date.now());
    if (onNodeDragStop) onNodeDragStop(event, node);
  }, [onNodeDragStop]);

  const filteredNodes = nodes.map((n) => ({
    ...n,
    selected:
      (searchTerm && n.data.meta.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      selectedNodes.some((sel) => sel.id === n.id),
  }));

  return (
  <ReactFlow
      nodes={filteredNodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onConnect={onConnect}
      onNodesChange={onNodesChange}
      onNodeClick={onNodeClick}
  onNodeDragStart={onNodeDragStart}
  onNodeDrag={onNodeDrag}
  onNodeDragStop={onNodeDragEnd}
  onPaneClick={onPaneClick}
      nodesDraggable={true}
      
      multiSelectionKeyCode="Shift"
      selectionOnDrag={true}
    >
      <MiniMap />
      <Controls />
      <Background />
    </ReactFlow>
  );
}

export default function App() {
  const [nodes, setNodes] = useState([
    createNode("outcome", { x: 400, y: 0 }, "Main Outcome", "Primary business or product outcome"),
  ]);
  const [edges, setEdges] = useState([]);
  const [selectedNodes, setSelectedNodes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [clipboard, setClipboard] = useState({ nodes: [], edges: [] });
  const [cutMode, setCutMode] = useState(false);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const dragTimeoutRef = React.useRef(null);

  const saveHistory = (newNodes, newEdges) => {
    const newState = { nodes: newNodes, edges: newEdges };
    setHistory((h) => [...h.slice(0, historyIndex + 1), newState]);
    setHistoryIndex((i) => i + 1);
    setFuture([]);
    setNodes(newNodes);
    setEdges(newEdges);
  };

  const undo = () => {
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    setNodes(prev.nodes);
    setEdges(prev.edges);
    setHistoryIndex((i) => i - 1);
  };

  const redo = () => {
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    setNodes(next.nodes);
    setEdges(next.edges);
    setHistoryIndex((i) => i + 1);
  };

  const jumpToHistory = (index) => {
    if (index < 0 || index >= history.length) return;
    const state = history[index];
    setNodes(state.nodes);
    setEdges(state.edges);
    setHistoryIndex(index);
  };

  const getChildren = (parentId) => edges.filter((e) => e.source === parentId).map((e) => e.target);

  const autoLayout = (nodesArg = null, edgesArg = null) => {
    // Use provided arrays if given, otherwise fall back to current state
    const targetNodes = nodesArg || nodes;
    const targetEdges = edgesArg || edges;

    const levelGap = 150;
    const siblingGap = 200;

    const positions = {};

    const getChildrenLocal = (parentId) => targetEdges.filter((e) => e.source === parentId).map((e) => e.target);

    const assignPos = (nodeId, level, xOffset) => {
      const children = getChildrenLocal(nodeId);
      const x = xOffset;
      const y = level * levelGap;
      positions[nodeId] = { x, y };

      if (children.length > 0) {
        const totalWidth = (children.length - 1) * siblingGap;
        children.forEach((childId, i) => {
          const childX = xOffset - totalWidth / 2 + i * siblingGap;
          assignPos(childId, level + 1, childX);
        });
      }
    };

    if (targetNodes.length > 0) {
      assignPos(targetNodes[0].id, 0, 400);
    }

    saveHistory(
      targetNodes.map((n) => ({
        ...n,
        position: positions[n.id] ? positions[n.id] : n.position,
      })),
      targetEdges
    );
  };

  const addChild = (parentId) => {
    const parent = nodes.find((n) => n.id === parentId);
    if (!parent) return;

    const parentType = parent.data.meta.type;
    let childType;
    if (parentType === "outcome") childType = "opportunity";
    else if (parentType === "opportunity") childType = "solution";
    else if (parentType === "solution") childType = "experiment";
    else return;

    // compute an initial position near the parent to avoid flicker from 0,0
    const parentPos = parent.position || { x: 200, y: 100 };
    const initialPos = { x: (parentPos.x || 200) + 120, y: (parentPos.y || 100) + 80 };
    const newNode = createNode(childType, initialPos, "New " + childType, "Description here...");
    const newEdges = [...edges, { id: uuidv4(), source: parent.id, target: newNode.id }];
    const newNodes = [...nodes, newNode];
    console.log(
      "addChild: parent=",
      parent.id,
      "parentPos=",
      parentPos,
      "newNode=",
      newNode.id,
      { newNodesLength: newNodes.length, newEdgesLength: newEdges.length }
    );
    saveHistory(newNodes, newEdges);
    // layout using the new arrays so the node stays visible; slightly longer delay for smoother render
    setTimeout(() => autoLayout(newNodes, newEdges), 200);
  };

  const addOutcome = () => {
    const newNode = createNode("outcome", { x: 400, y: 0 }, "Outcome");
    const newNodes = [...nodes, newNode];
    console.log("Adding outcome", newNode.id);
    saveHistory(newNodes, edges);
    // give ReactFlow a moment to render
    setTimeout(() => {
      // select the newly added node
      setSelectedNodes([newNode]);
    }, 50);
  };

  const updateNode = (id, title, description) => {
    saveHistory(
      nodes.map((n) =>
        n.id === id
          ? {
              ...n,
              data: {
                ...n.data,
                label: `[${n.data.meta.type}] ${title}`,
                meta: { ...n.data.meta, title, description },
              },
            }
          : n
      ),
      edges
    );
  };

  const handleNodeDragStop = () => {
    // debounce rapid drags
    if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
    dragTimeoutRef.current = setTimeout(() => {
      saveHistory(nodes, edges);
    }, 200);
  };

  const deleteNodes = (ids) => {
  const newNodes = nodes.filter((n) => !ids.includes(n.id));
  const newEdges = edges.filter((e) => !ids.includes(e.source) && !ids.includes(e.target));
  saveHistory(newNodes, newEdges);
  setSelectedNodes([]);
  setTimeout(() => autoLayout(newNodes, newEdges), 50);
  };

  const copyNodes = () => {
    const selectedIds = selectedNodes.map((n) => n.id);
    const copiedNodes = selectedNodes.map((n) => ({ ...n }));
    const copiedEdges = edges.filter((e) => selectedIds.includes(e.source) && selectedIds.includes(e.target));
    setClipboard({ nodes: copiedNodes, edges: copiedEdges });
    setCutMode(false);
  };

  const cutNodes = () => {
    const selectedIds = selectedNodes.map((n) => n.id);
    const copiedNodes = selectedNodes.map((n) => ({ ...n }));
    const copiedEdges = edges.filter((e) => selectedIds.includes(e.source) && selectedIds.includes(e.target));
    setClipboard({ nodes: copiedNodes, edges: copiedEdges });
    setCutMode(true);
  };

  const pasteNodes = () => {
    if (clipboard.nodes.length === 0) return;

    const offset = 50;
    const idMap = {};

    const newNodes = clipboard.nodes.map((n) => {
      const newId = uuidv4();
      idMap[n.id] = newId;
      return {
        ...n,
        id: newId,
        position: { x: n.position.x + offset, y: n.position.y + offset },
      };
    });

    const newEdges = clipboard.edges.map((e) => ({
      ...e,
      id: uuidv4(),
      source: idMap[e.source],
      target: idMap[e.target],
    }));

    let finalNodes = [...nodes, ...newNodes];
    let finalEdges = [...edges, ...newEdges];

    if (cutMode) {
      const cutIds = clipboard.nodes.map((n) => n.id);
      finalNodes = finalNodes.filter((n) => !cutIds.includes(n.id));
      finalEdges = finalEdges.filter((e) => !cutIds.includes(e.source) && !cutIds.includes(e.target));
      setCutMode(false);
    }
  saveHistory(finalNodes, finalEdges);
  setSelectedNodes(newNodes);
  setTimeout(() => autoLayout(finalNodes, finalEdges), 200);
  };

  const duplicateNodes = () => {
    if (selectedNodes.length === 0) return;

    const offset = 50;
    const idMap = {};

    const newNodes = selectedNodes.map((n) => {
      const newId = uuidv4();
      idMap[n.id] = newId;
      return {
        ...n,
        id: newId,
        position: { x: n.position.x + offset, y: n.position.y + offset },
      };
    });

    const newEdges = edges
      .filter((e) => selectedNodes.some((n) => n.id === e.source) && selectedNodes.some((n) => n.id === e.target))
      .map((e) => ({
        ...e,
        id: uuidv4(),
        source: idMap[e.source],
        target: idMap[e.target],
      }));

    saveHistory([...nodes, ...newNodes], [...edges, ...newEdges]);
    setSelectedNodes(newNodes);
  };

  const closeEditor = () => {
    // clear selectedNodes and also clear the .selected flag on nodes so ReactFlow selection updates
    setSelectedNodes([]);
    setNodes((prev) => prev.map((n) => ({ ...n, selected: false })));
  };

  const exportTree = () => {
    const data = { nodes, edges };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "opportunity_tree.json";
    a.click();
  };

  const importTree = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
  const newNodes = data.nodes || [];
  const newEdges = data.edges || [];
  saveHistory(newNodes, newEdges);
  setTimeout(() => autoLayout(newNodes, newEdges), 200);
      } catch (err) {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  const focusNode = () => {
    if (!searchTerm) return;
    const node = nodes.find((n) => n.data.meta.title.toLowerCase().includes(searchTerm.toLowerCase()));
    if (node) {
      setSelectedNodes([node]);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "/") {
        e.preventDefault();
        const searchBox = document.getElementById("search-box");
        if (searchBox) searchBox.focus();
      }
      if (e.key === "Delete" && selectedNodes.length > 0) {
        deleteNodes(selectedNodes.map((n) => n.id));
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "y") {
        redo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        copyNodes();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x") {
        cutNodes();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        pasteNodes();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        duplicateNodes();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodes, nodes, edges, history, future, clipboard, cutMode, historyIndex]);

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex" }}>
      <ReactFlowProvider>
        <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
          <div style={{ position: "absolute", inset: 0 }}>
            <FlowWrapper
            nodes={nodes}
            edges={edges}
            setNodes={setNodes}
            setEdges={setEdges}
            selectedNodes={selectedNodes}
            setSelectedNodes={setSelectedNodes}
            searchTerm={searchTerm}
              onNodeDragStop={handleNodeDragStop}
          />
          </div>
        </div>
      </ReactFlowProvider>
      <div
        style={{
          width: 320,
          background: "#fbfdff",
          boxShadow: "0 6px 18px rgba(16,24,40,0.04)",
          borderLeft: "1px solid #eef2f7",
          padding: 18,
          overflowY: "auto",
          borderRadius: "0 8px 8px 0",
        }}
      >
        <div className="flex mb-4 space-x-2">
          <input
            id="search-box"
            type="text"
            className="flex-1 border p-2"
            placeholder="Search nodes by title... (/ to focus)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="px-3 py-2 bg-blue-600 text-white rounded" onClick={focusNode}>
            Go
          </button>
        </div>

        {selectedNodes.length === 1 ? (
          <div>
            <h2 className="text-xl font-bold mb-2">Edit Node</h2>
            <p className="text-sm mb-1">Type: {selectedNodes[0].data.meta.type}</p>
            <input
              className="w-full border p-2 mb-2"
              value={selectedNodes[0].data.meta.title}
              onChange={(e) =>
                updateNode(selectedNodes[0].id, e.target.value, selectedNodes[0].data.meta.description)
              }
            />
            <textarea
              className="w-full border p-2 mb-2"
              rows={4}
              value={selectedNodes[0].data.meta.description}
              onChange={(e) => updateNode(selectedNodes[0].id, selectedNodes[0].data.meta.title, e.target.value)}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Btn variant="danger" onClick={() => deleteNodes([selectedNodes[0].id])}>
                Delete
              </Btn>
              <Btn variant="neutral" onClick={duplicateNodes}>
                Duplicate
              </Btn>
              <Btn variant="primary" onClick={() => addChild(selectedNodes[0].id)}>
                Add Child
              </Btn>
              <Btn variant="ghost" onClick={closeEditor}>
                Close
              </Btn>
              <Btn variant="neutral" onClick={copyNodes}>
                Copy
              </Btn>
              <Btn variant="warn" onClick={cutNodes}>
                Cut
              </Btn>
              <Btn variant="neutral" onClick={pasteNodes}>
                Paste
              </Btn>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-lg font-semibold mb-2">Actions</h2>
            <div className="space-y-2">
              <div style={{ display: "grid", gap: 10 }}>
                <Btn variant="success" onClick={addOutcome} title="Add a top-level outcome">
                  Add Outcome
                </Btn>
                <Btn variant="primary" onClick={autoLayout} title="Automatically layout the tree">
                  Auto Layout
                </Btn>
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="neutral" style={{ flex: 1 }} onClick={undo} title="Undo">
                    Undo
                  </Btn>
                  <Btn variant="neutral" style={{ flex: 1 }} onClick={redo} title="Redo">
                    Redo
                  </Btn>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="primary" style={{ flex: 1 }} onClick={copyNodes} title="Copy selected">
                    Copy
                  </Btn>
                  <Btn variant="warn" style={{ flex: 1 }} onClick={cutNodes} title="Cut selected">
                    Cut
                  </Btn>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="success" style={{ flex: 1 }} onClick={pasteNodes} title="Paste from clipboard">
                    Paste
                  </Btn>
                  <Btn variant="ghost" style={{ flex: 1 }} onClick={duplicateNodes} title="Duplicate selected">
                    Duplicate
                  </Btn>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="neutral" style={{ flex: 1 }} onClick={exportTree} title="Export tree">
                    Export
                  </Btn>
                  <label style={{ flex: 1 }}>
                    <Btn variant="neutral" style={{ width: "100%" }} title="Import tree">
                      Import
                    </Btn>
                    <input type="file" accept="application/json" onChange={importTree} style={{ display: "none" }} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 text-sm text-gray-600">
          <div>History index: {historyIndex}</div>
          <div>Nodes: {nodes.length} · Edges: {edges.length}</div>
        </div>
      </div>
    </div>
  );
}
