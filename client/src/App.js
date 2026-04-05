import React, { useEffect, useState } from "react";
import socket from "./socket";

function App() {
  const [tasks, setTasks] = useState([]);
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [assignedIntern, setAssignedIntern] = useState("");

  // SOCKET
  useEffect(() => {
    socket.on("loadTasks", setTasks);
    socket.on("updateTasks", setTasks);

    return () => {
      socket.off("loadTasks");
      socket.off("updateTasks");
    };
  }, []);

  const clean = (text) => (text || "").toLowerCase().trim();

  // LOGIN
  const handleLogin = (selectedRole) => {
    if (!name.trim()) {
      alert("Enter your name");
      return;
    }
    setRole(selectedRole);
  };

  // ADD TASK (HR)
  const addTask = () => {
    if (!taskTitle || !assignedIntern) {
      alert("Fill all fields");
      return;
    }

    socket.emit("addTask", {
      title: taskTitle,
      status: "todo",
      assignedTo: clean(assignedIntern),
    });

    setTaskTitle("");
    setAssignedIntern("");
  };

  // DRAG DROP
  const handleDrop = (e, status) => {
    const id = e.dataTransfer.getData("taskId");

    const task = tasks.find((t) => t._id.toString() === id);

    if (task) {
      socket.emit("updateTask", {
        ...task,
        status: status,
      });
    }
  };

  // EDIT
  const editTask = (task) => {
    const newTitle = prompt("Edit task:", task.title);
    if (newTitle) {
      socket.emit("editTask", { ...task, title: newTitle });
    }
  };

  // DELETE
  const deleteTask = (id) => {
    socket.emit("deleteTask", id);
  };

  // 🔥 ALL USERS SEE ALL TASKS
  const visibleTasks = tasks;

  const getTasks = (status) =>
    visibleTasks.filter((t) => t.status === status);

  // LOGIN UI
  if (!role) {
    return (
      <div style={center}>
        <h2>Login</h2>

        <input
          placeholder="Enter your name"
          onChange={(e) => setName(e.target.value)}
        />

        <br /><br />

        <button onClick={() => handleLogin("hr")}>HR Login</button>
        <button onClick={() => handleLogin("intern")}>Intern Login</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>{role.toUpperCase()} PANEL - {name}</h2>

      {/* HR ADD */}
      {role === "hr" && (
        <div style={box}>
          <input
            placeholder="Task title"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />

          <input
            placeholder="Assign intern"
            value={assignedIntern}
            onChange={(e) => setAssignedIntern(e.target.value)}
          />

          <button onClick={addTask}>Add</button>
        </div>
      )}

      <div style={board}>
        <Column
          title="Todo"
          status="todo"
          tasks={getTasks("todo")}
          handleDrop={handleDrop}
          role={role}
          name={name}
          editTask={editTask}
          deleteTask={deleteTask}
        />
        <Column
          title="In Progress"
          status="inprogress"
          tasks={getTasks("inprogress")}
          handleDrop={handleDrop}
          role={role}
          name={name}
          editTask={editTask}
          deleteTask={deleteTask}
        />
        <Column
          title="Done"
          status="done"
          tasks={getTasks("done")}
          handleDrop={handleDrop}
          role={role}
          name={name}
          editTask={editTask}
          deleteTask={deleteTask}
        />
      </div>
    </div>
  );
}

// COLUMN
function Column({
  title,
  status,
  tasks,
  handleDrop,
  role,
  name,
  editTask,
  deleteTask,
}) {
  const clean = (text) => (text || "").toLowerCase().trim();

  return (
    <div
      style={column}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => handleDrop(e, status)}
    >
      <h3>{title}</h3>

      {tasks.map((t) => {
        const canDrag =
          role === "hr" || clean(t.assignedTo) === clean(name);

        return (
          <div
            key={t._id}
            style={taskBox}
            draggable={canDrag}
            onDragStart={(e) =>
              e.dataTransfer.setData("taskId", t._id.toString())
            }
          >
            <b>{t.title}</b>
            <p style={{ fontSize: 12 }}>
              Assigned to: {t.assignedTo}
            </p>

            {/* HR controls */}
            {role === "hr" && (
              <>
                <button onClick={() => editTask(t)}>Edit</button>
                <button onClick={() => deleteTask(t._id)}>Delete</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

// STYLES
const center = {
  textAlign: "center",
  marginTop: "100px",
};

const board = {
  display: "flex",
  gap: "20px",
};

const column = {
  flex: 1,
  background: "#eee",
  padding: "10px",
  borderRadius: "10px",
  minHeight: "300px",
};

const taskBox = {
  background: "white",
  padding: "10px",
  margin: "10px 0",
  borderRadius: "5px",
  cursor: "grab",
};

const box = {
  marginBottom: "20px",
};

export default App;