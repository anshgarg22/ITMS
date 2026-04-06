import KanbanColumn from "./KanbanColumn"

export default function KanbanBoard({ tasks, setTasks, onTaskMoved }) {

const onDragStart = (e,id)=>{
e.dataTransfer.setData("taskId",String(id))
}

const onDrop = (e,status)=>{
const id = e.dataTransfer.getData("taskId")

setTasks(prev =>
prev.map(task =>
task.id === Number(id)
? { ...task, status }
: task
)
)
onTaskMoved?.(Number(id), status)
}

const allowDrop = (e)=>e.preventDefault()

return(

<div className="flex gap-6 overflow-x-auto pb-6">

<KanbanColumn
title="To Do"
status="todo"
tasks={tasks.filter(t=>t.status==="todo")}
onDragStart={onDragStart}
onDrop={onDrop}
allowDrop={allowDrop}
/>

<KanbanColumn
title="In Progress"
status="doing"
tasks={tasks.filter(t=>t.status==="doing")}
onDragStart={onDragStart}
onDrop={onDrop}
allowDrop={allowDrop}
/>

<KanbanColumn
title="Done"
status="done"
tasks={tasks.filter(t=>t.status==="done")}
onDragStart={onDragStart}
onDrop={onDrop}
allowDrop={allowDrop}
/>

</div>

)
}