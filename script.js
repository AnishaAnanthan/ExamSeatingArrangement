// New color palette for full boxes
const defaultDepts = [
  {name:'CSE', color:'#1abc9c', count:6},
  {name:'ECE', color:'#e67e22', count:6},
  {name:'IT', color:'#9b59b6', count:6},
  {name:'MECH', color:'#e74c3c', count:6},
  {name:'CIVIL', color:'#3498db', count:6},
];

let departments = [];

function $(sel){ return document.querySelector(sel); }
function $all(sel){ return Array.from(document.querySelectorAll(sel)); }

function initDeptInputs(){
  const container = $('#deptInputs');
  container.innerHTML = '';
  departments.forEach((d,i)=>{
    const div = document.createElement('div');
    div.innerHTML = `
      <input type="text" class="dept-name" value="${d.name}" data-i="${i}" />
      <input type="color" class="dept-color" value="${d.color}" data-i="${i}" />
      <input type="number" class="dept-count" value="${d.count}" min="0" data-i="${i}" />
      <button class="remove" data-i="${i}">X</button>
    `;
    container.appendChild(div);
  });
  attachDeptEvents();
}

function attachDeptEvents(){
  $all('.dept-name').forEach(i=>i.oninput=e=>departments[+e.target.dataset.i].name=e.target.value);
  $all('.dept-color').forEach(i=>i.oninput=e=>departments[+e.target.dataset.i].color=e.target.value);
  $all('.dept-count').forEach(i=>i.oninput=e=>departments[+e.target.dataset.i].count=+e.target.value);
  $all('.remove').forEach(b=>b.onclick=e=>{departments.splice(+e.target.dataset.i,1); initDeptInputs();});
}

function createDefaultIfEmpty(){ if(departments.length===0) departments = JSON.parse(JSON.stringify(defaultDepts)); }

document.addEventListener('DOMContentLoaded', ()=>{
  departments = JSON.parse(JSON.stringify(defaultDepts));
  initDeptInputs();
  $('#addDept').onclick = ()=>{ departments.push({name:'NEW', color:'#7f8c8d', count:1}); initDeptInputs(); };
  $('#generate').onclick = generateSeating;
  $('#shuffle').onclick = ()=>{ departments.sort(()=>Math.random()-0.5); generateSeating(); };
  $('#download').onclick = downloadImage;
});

function downloadImage(){
  html2canvas($('#seatingArea')).then(canvas=>{
    const link = document.createElement('a');
    link.href = canvas.toDataURL();
    link.download = 'seating.png';
    link.click();
  });
}

function generateSeating(){
  const rows = +$('#rows').value;
  const cols = +$('#cols').value;
  createDefaultIfEmpty();
  const totalSeats = rows*cols;
  const sumCounts = departments.reduce((s,d)=>s+(d.count||0),0);
  const seatingArea = $('#seatingArea');
  seatingArea.innerHTML = '';
  if(sumCounts!==totalSeats){
    const alert = document.createElement('div');
    alert.className='alert';
    alert.textContent=`Total students (${sumCounts}) doesn't match grid capacity (${totalSeats})`;
    seatingArea.appendChild(alert);
    return;
  }

  const grid = Array(rows).fill(null).map(()=>Array(cols).fill(null));
  const counts = {};
  departments.forEach(d=>counts[d.name]=d.count);

  function neighbors(r,c){
    const n=[];
    if(r>0) n.push(grid[r-1][c]);
    if(c>0) n.push(grid[r][c-1]);
    if(r<rows-1) n.push(grid[r+1][c]);
    if(c<cols-1) n.push(grid[r][c+1]);
    return n.filter(Boolean).map(x=>x.name);
  }

  const cells=[];
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) cells.push([r,c]);
  let attempts=0, maxAttempts=200000;

  function backtrack(idx){
    if(attempts++>maxAttempts) return false;
    if(idx===cells.length) return true;
    const [r,c]=cells[idx];
    const cand = Object.keys(counts).filter(k=>counts[k]>0 && !neighbors(r,c).includes(k))
      .sort((a,b)=>counts[b]-counts[a]);
    for(const name of cand){
      grid[r][c]={name, color:departments.find(d=>d.name===name).color};
      counts[name]--;
      if(backtrack(idx+1)) return true;
      counts[name]++;
      grid[r][c]=null;
    }
    return false;
  }

  if(!backtrack(0)){
    const alert = document.createElement('div');
    alert.className='alert';
    alert.textContent='Rearrangement not possible for given input.';
    seatingArea.appendChild(alert);
    return;
  }

  // Render seating as CSS grid
  const table = document.createElement('div');
  table.className='seating-grid';
  table.style.gridTemplateColumns = `repeat(${cols}, 60px)`;
  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      const cell = grid[r][c];
      const seat = document.createElement('div');
      seat.className='seat';
      seat.style.background = cell.color;
      seat.textContent = `R${r+1}${c+1}`;
      table.appendChild(seat);
    }
  }
  seatingArea.appendChild(table);
}
