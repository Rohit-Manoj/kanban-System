import React, { useEffect, useState } from "react";
import io from "socket.io-client";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const socket = io("http://localhost:5000");

function Board() {
  const [tasks, setTasks] = useState([]);
  const [role, setRole] = useState("");
  const [user, setUser] = useState("");

  useEffect(() => {
    socket.on("loadTasks", (data) => setTasks(data));
    socket.on("updateTasks", (data) => setTasks(data));

    return () => {
      socket.off("loadTasks");
      socket.off("updateTasks");
    };
  }, []);

  // ➕ ADD
  const addTask = () => {
    const name = prompt("Enter intern name:");
    if (!name) return;

    const title = prompt("Enter task title:");
    if (!title) return;

    socket.emit("addTask", {
      title,
      status: "todo",
      assignedTo: name.toLowerCase(),
    });
  };

  // 🗑 DELETE
  const deleteTask = (id) => {
    socket.emit("deleteTask", id);
  };

  // ✏️ EDIT
  const editTask = (task) => {
    const newTitle = prompt("Edit task title:", task.title);
    if (!newTitle) return;

    socket.emit("editTask", {
      ...task,
      title: newTitle,
    });
  };

  // 🔄 DRAG
  const onDragEnd = (result) => {
    if (!result.destination) return;

    const { draggableId, destination } = result;

    const updatedTasks = tasks.map((task) =>
      task._id.toString() === draggableId
        ? { ...task, status: destination.droppableId }
        : task
    );

    const movedTask = updatedTasks.find(
      (t) => t._id.toString() === draggableId
    );

    socket.emit("updateTask", movedTask);
  };

  // FILTER
  const getTasks = (status) => {
    return tasks.filter(
      (t) => t.status === status && t.assignedTo
    );
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Kanban Board</h2>

      {!role && (
        <div>
          <button onClick={() => setRole("hr")}>Login as HR</button>

          <button
            onClick={() => {
              const name = prompt("Enter your name:");
              if (!name) return;

              setRole("intern");
              setUser(name.toLowerCase());
            }}
          >
            Login as Intern
          </button>
        </div>
      )}

      {role && (
        <h3>
          Logged in as: {role} {user && `(${user})`}
        </h3>
      )}

      {role === "hr" && (
        <button onClick={addTask}>Add Task</button>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{ display: "flex", gap: "20px", marginTop: "20px" }}>
          {["todo", "inprogress", "done"].map((status) => (
            <Droppable droppableId={status} key={status}>
              {(provided) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  style={{
                    border: "1px solid black",
                    padding: "10px",
                    width: "30%",
                    minHeight: "300px",
                  }}
                >
                  <h3>{status.toUpperCase()}</h3>

                  {getTasks(status).map((task, index) => (
                    <Draggable
                      key={task._id}
                      draggableId={task._id.toString()}
                      index={index}
                      isDragDisabled={
                        role !== "intern" || task.assignedTo !== user
                      }
                    >
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          style={{
                            padding: "10px",
                            margin: "10px 0",
                            background: "white",
                            border: "1px solid gray",
                            ...provided.draggableProps.style,
                          }}
                        >
                          <p><b>{task.title}</b></p>
                          <p>Assigned: {task.assignedTo}</p>

                          {/* ✏️ EDIT BUTTON */}
                          {role === "hr" && (
                            <button onClick={() => editTask(task)}>
                              Edit
                            </button>
                          )}

                          {/* 🗑 DELETE BUTTON */}
                          {role === "hr" && (
                            <button onClick={() => deleteTask(task._id)}>
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </Draggable>
                  ))}

                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}

export default Board;