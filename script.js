(() => {
  const KEY_EMP = "attendance_employees_v2";
  const KEY_HR = "attendance_hrs_v2";

  let employees = JSON.parse(localStorage.getItem(KEY_EMP) || "[]");
  let hrs = JSON.parse(localStorage.getItem(KEY_HR) || "[]");
  let currentHR = null;

  const el = id => document.getElementById(id);
  const q = sel => document.querySelector(sel);

  function saveEmployees() { localStorage.setItem(KEY_EMP, JSON.stringify(employees)); }
  function saveHRs() { localStorage.setItem(KEY_HR, JSON.stringify(hrs)); }
  function fmtDate(d=new Date()){ const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,"0"), day=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${day}`;}
  function fmtTime(d=new Date()){return d.toTimeString().split(" ")[0];}

  function showScreen(id){document.querySelectorAll(".screen").forEach(s=>s.classList.add("hidden")); document.getElementById(id).classList.remove("hidden");}

  // Employee
  function refreshEmployeeState(){
    const empId = el("empIdInput").value.trim();
    if(!empId){el("empLoginBtn").disabled=false; el("empLogoutBtn").disabled=true; el("employeeStatus").textContent=""; return;}
    const today = fmtDate();
    const rec = employees.find(r=>r.empId===empId && r.date===today);
    if(rec && !rec.logoutTime){el("empLoginBtn").disabled=true; el("empLogoutBtn").disabled=false; el("employeeStatus").textContent=`Logged in today at ${rec.loginTime}`;}
    else if(rec && rec.logoutTime){el("empLoginBtn").disabled=false; el("empLogoutBtn").disabled=true; el("employeeStatus").textContent=`Last logout today at ${rec.logoutTime}`;}
    else {el("empLoginBtn").disabled=false; el("empLogoutBtn").disabled=true; el("employeeStatus").textContent=`Not logged in today`;}
  }

  function employeeLogin(){
    const empId = el("empIdInput").value.trim();
    if(!empId) return alert("Enter Employee ID");
    const today = fmtDate(); const now=fmtTime();
    let rec = employees.find(r=>r.empId===empId && r.date===today);
    if(rec) rec.loginTime=now; else employees.push({empId,date:today,loginTime:now,logoutTime:"",permission:"",permissionTaken:""});
    saveEmployees(); refreshEmployeeState(); alert(`Login recorded for ${empId} at ${now}`);
  }

  function employeeLogout(){
    const empId = el("empIdInput").value.trim();
    if(!empId) return alert("Enter Employee ID");
    const today = fmtDate(); const now=fmtTime();
    const rec = employees.find(r=>r.empId===empId && r.date===today);
    if(!rec) return alert("No login record found for today");
    rec.logoutTime = now; saveEmployees(); refreshEmployeeState();
    alert(`Logout recorded for ${empId} at ${now}`);
  }

  function sendPermissionRequest(){
    const empId = el("empIdInput").value.trim();
    const permission = el("permissionSelect").value;
    if(!empId) return alert("Enter Employee ID");
    if(!permission) return alert("Select permission");
    const today = fmtDate();
    let rec = employees.find(r=>r.empId===empId && r.date===today);
    if(!rec) return alert("Please login first before sending permission request");
    rec.permission = permission; rec.permissionTaken="";
    saveEmployees(); alert("Permission request sent to HR (pending)");
  }

  // HR
  function createHrAccount(){
    const name=el("newHrNameInput").value.trim();
    const id=el("newHrIdInput").value.trim();
    const pass=el("newHrPasswordInput").value;
    const confirm=el("newHrConfirmPasswordInput").value;
    if(!name||!id||!pass) return alert("Fill all fields");
    if(pass!==confirm) return alert("Passwords do not match");
    if(hrs.some(h=>h.hrId===id)) return alert("HR ID already exists");
    hrs.push({name,hrId:id,password:pass}); saveHRs();
    el("createHrStatus").textContent="HR account created. Please login.";
    el("newHrNameInput").value=""; el("newHrIdInput").value=""; el("newHrPasswordInput").value=""; el("newHrConfirmPasswordInput").value="";
    setTimeout(()=>showScreen("hrLoginScreen"),700);
  }

  function hrLogin(){
    const id=el("hrIdInput").value.trim(); const pass=el("hrPasswordInput").value;
    const hr = hrs.find(h=>h.hrId===id && h.password===pass);
    if(!hr){el("hrLoginStatus").textContent="Invalid HR credentials"; return;}
    currentHR = hr; el("hrLoginStatus").textContent=`Welcome ${hr.name}`;
    el("hrIdInput").value=""; el("hrPasswordInput").value="";
    populateHrRequestsTable(); showScreen("hrRequestsScreen");
  }

  function hrLogout(){currentHR=null; showScreen("hrLoginScreen");}

  function populateHrRequestsTable(){
    const tbody=q("#hrRequestsTable tbody"); tbody.innerHTML="";
    employees.forEach((rec,idx)=>{
      const actionHtml= rec.permission && !rec.permissionTaken ? `<button class="acceptBtn" data-idx="${idx}">Accept</button><button class="declineBtn" data-idx="${idx}">Decline</button>` : "";
      const permissionTakenDisplay = rec.permissionTaken ? (rec.permissionTaken + " for " + rec.permission) : (rec.permission ? "" : "");
      const displayText = rec.permissionTaken ? (rec.permissionTaken==='Granted' ? `Granted for ${rec.permission}` : `Declined permission for ${rec.permission}`) : "";
      const tr = document.createElement("tr");
      tr.innerHTML=`<td>${rec.empId||""}</td><td>${rec.date||""}</td><td>${rec.loginTime||""}</td><td>${rec.logoutTime||""}</td><td>${displayText}</td><td class="action-cell">${actionHtml}</td>`;
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll(".acceptBtn").forEach(btn=>btn.addEventListener("click",()=>{grantPermission(Number(btn.dataset.idx));}));
    tbody.querySelectorAll(".declineBtn").forEach(btn=>btn.addEventListener("click",()=>{denyPermission(Number(btn.dataset.idx));}));
  }

  function grantPermission(idx){ employees[idx].permissionTaken="Granted"; saveEmployees(); populateHrRequestsTable(); el("hrPanelStatus").textContent=`Permission granted for ${employees[idx].empId}`;}
  function denyPermission(idx){ employees[idx].permissionTaken="Not Granted"; saveEmployees(); populateHrRequestsTable(); el("hrPanelStatus").textContent=`Permission declined for ${employees[idx].empId}`;}

  function exportToExcel(){
    const header = ["Employee ID","Date","Login Time","Logout Time","Permission Taken"];
    const data=[header];
    employees.forEach(r=>{
      let text="";
      if(r.permissionTaken){
        text=r.permissionTaken==='Granted' ? `Granted for ${r.permission}` : `Declined permission for ${r.permission}`;
      }
      data.push([r.empId,r.date,r.loginTime,r.logoutTime,text]);
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb,ws,"Daily Attendance");
    XLSX.writeFile(wb,"Daily_Attendance.xlsx");
  }

  document.addEventListener("DOMContentLoaded",()=>{
    // Header HR Login
    el("headerHrLoginBtn").addEventListener("click",()=>showScreen("hrLoginScreen"));

    // Employee buttons
    el("empLoginBtn").addEventListener("click",employeeLogin);
    el("empLogoutBtn").addEventListener("click",employeeLogout);
    el("empIdInput").addEventListener("input",refreshEmployeeState);
    el("permissionSelect").addEventListener("change",()=>{el("sendPermissionBtn").disabled = el("permissionSelect").value===""});
    el("sendPermissionBtn").addEventListener("click",sendPermissionRequest);

    // HR login & create
    el("createHrBtn").addEventListener("click",createHrAccount);
    el("hrLoginBtn").addEventListener("click",hrLogin);
    el("hrLogoutBtn").addEventListener("click",hrLogout);
    el("exportExcelBtn").addEventListener("click",exportToExcel);

    // Screen navigation
    el("goToCreateHrBtn").addEventListener("click",()=>showScreen("hrCreateScreen"));
    el("backToEmployeeFromHrLoginBtn").addEventListener("click",()=>showScreen("employeeScreen"));
    el("backToHrLoginFromCreateBtn").addEventListener("click",()=>showScreen("hrLoginScreen"));

    showScreen("employeeScreen");
    refreshEmployeeState();
  });
})();
