document.addEventListener("DOMContentLoaded", function () {
  fetch("/static/data/transformed_data.json")
    .then((res) => res.json())
    .then((data) => {
      renderSummaryCards(data);
      renderChartsFromHistory();
      renderErrorClusters(data);
      renderFlakyTests(data);
      fetchSummary();
    });

  document.getElementById("generateSummaryBtn").addEventListener("click", async () => {
    const pre = document.getElementById("aiSummary");
    pre.innerText = "⏳ Generating summary...";
    try {
      const res = await fetch("/get_summary");
      const json = await res.json();
      pre.innerText = typeof json.summary === 'string'
  ? json.summary
  : JSON.stringify(json.summary, null, 2);
    } catch (err) {
      pre.innerText = "❌ Failed to fetch summary.";
      console.error(err);
    }
  });
});

async function fetchSummary() {
  const pre = document.getElementById("aiSummary");
  pre.innerText = "⏳ Generating summary...";
  try {
    const res = await fetch("/get_summary");
    const json = await res.json();
    pre.innerText = json.summary || "No summary available.";
  } catch (err) {
    pre.innerText = "❌ Failed to fetch summary.";
    console.error(err);
  }
}

// ---------- Summary Cards ----------
function renderSummaryCards(data) {
  const allTests = data.EXECUTIONS[0].tests;
  const total = allTests.length;
  const passed = allTests.filter(t => t.status === "pass").length;
  const failed = allTests.filter(t => t.status === "fail").length;
  const skipped = allTests.filter(t => t.status === "skipped").length;

  document.getElementById("totalTests").innerText = total;
  document.getElementById("passedTests").innerText = passed;
  document.getElementById("failedTests").innerText = failed;
  document.getElementById("skippedTests").innerText = skipped;
}

// ---------- Charts ----------
function renderCharts(data) {
  const tests = data.EXECUTIONS[0].tests;
  const labels = tests.map((t, i) => `#${i + 1}`);
  const trendData = tests.map((t, i) => (t.status === "pass" ? 1 : t.status === "fail" ? -1 : 0) + i);
  const pieCounts = {
    Passed: tests.filter(t => t.status === "pass").length,
    Failed: tests.filter(t => t.status === "fail").length,
    Skipped: tests.filter(t => t.status === "skipped").length
  };

  // Bar Chart
  new Chart(document.getElementById("barChart").getContext("2d"), {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Bar Outcome (1=Pass, -1=Fail)",
        data: trendData,
        backgroundColor: trendData.map(val => val > 0 ? "green" : val < 0 ? "red" : "gray")
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  // Pie chart - Outcome distribution
  new Chart(document.getElementById("pieChart").getContext("2d"), {
    type: "pie",
    data: {
      labels: Object.keys(pieCounts),
      datasets: [{
        data: Object.values(pieCounts),
        backgroundColor: ["green", "red", "gray"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  // Line chart - Execution trend
  new Chart(document.getElementById("lineChart").getContext("2d"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Execution Trend",
        data: trendData,
        borderColor: "blue",
        tension: 0.3,
        fill: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}


// ---------- Error Clusters ----------
function renderErrorClusters(data) {
  const tableBody = document.querySelector("#errorTable tbody");
  const errorDropdown = document.getElementById("allErrorsDropdown");
  const moduleDropdown = document.getElementById("moduleFilter");
  const allTests = data.EXECUTIONS[0].tests;

  const errorSet = new Set();
  const moduleSet = new Set();

  tableBody.innerHTML = "";
  errorDropdown.innerHTML = '<option value="">All Errors</option>';
  moduleDropdown.innerHTML = '<option value="">All Modules</option>';

  allTests.forEach(t => {
    if (t.error) errorSet.add(t.error);
    if (t.module) moduleSet.add(t.module);
  });

  // Populate dropdowns
  for (const err of errorSet) {
    errorDropdown.innerHTML += `<option value="${err}">${err.slice(0, 50)}</option>`;
  }

  for (const mod of moduleSet) {
    moduleDropdown.innerHTML += `<option value="${mod}">${mod}</option>`;
  }

  function renderTable(filteredTests) {
    tableBody.innerHTML = "";
    filteredTests.forEach(t => {
      if (t.error) {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${t.error}</td>
          <td>${t.module || "N/A"}</td>
          <td>${t.status}</td>
          <td>${t.name}</td>
          <td><button class="btn btn-sm btn-primary">View</button></td>
        `;
        tableBody.appendChild(tr);
      }
    });
  }

  function applyFilters() {
    const selectedError = errorDropdown.value;
    const selectedModule = moduleDropdown.value;

    const filtered = allTests.filter(t => {
      const matchError = !selectedError || t.error === selectedError;
      const matchModule = !selectedModule || t.module === selectedModule;
      return matchError && matchModule;
    });

    renderTable(filtered);
  }

  // Initial render
  renderTable(allTests.filter(t => t.error));

  // Bind dropdowns
  errorDropdown.addEventListener("change", applyFilters);
  moduleDropdown.addEventListener("change", applyFilters);
}


// ---------- Flaky Tests ----------
function renderFlakyTests(data) {
  const tbody = document.getElementById("flakyTableBodyStandalone");
  if (!tbody) return;

  const executions = data.EXECUTIONS;
  const testStats = {};
  const testDetails = {};

  // Track pass/fail and store executions
  executions.forEach(exec => {
    exec.tests.forEach(test => {
      const name = test.name;
      if (!testStats[name]) {
        testStats[name] = { passed: 0, failed: 0 };
        testDetails[name] = [];
      }

      if (test.status === "pass") testStats[name].passed++;
      if (test.status === "fail") testStats[name].failed++;

      testDetails[name].push(test);
    });
  });

  const flakyTests = Object.entries(testStats).filter(
    ([name, stats]) => stats.passed > 0 && stats.failed > 0
  );

  tbody.innerHTML = "";

  flakyTests.forEach(([name, stats]) => {
    const score = (stats.failed / (stats.passed + stats.failed)).toFixed(2);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${name}</td>
      <td>${stats.passed}</td>
      <td>${stats.failed}</td>
      <td>${score}</td>
      <td><button class="btn btn-sm btn-outline-info" data-test="${name}">View Details</button></td>
    `;
    tbody.appendChild(tr);
  });

  // Enable modal/details on click
  tbody.querySelectorAll("button[data-test]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const testName = e.target.getAttribute("data-test");
      const details = testDetails[testName] || [];

      const msg = details.map((d, i) => 
        `#${i + 1}. Status: ${d.status}\nModule: ${d.module || 'N/A'}\nError: ${d.error || 'None'}\n---`
      ).join("\n");

      alert(`Test Details: ${testName}\n\n${msg}`);
    });
  });
}

// ---------- Real Trend Chart from test_history.json ----------
function renderChartsFromHistory() {
  fetch("/static/data/test_history.json")
    .then((res) => res.json())
    .then((history) => {
      const labels = history.map((run) => run.timestamp);
      const total = history.map((run) => run.total);
      const passed = history.map((run) => run.passed);
      const failed = history.map((run) => run.failed);
      const skipped = history.map((run) => run.skipped);

      // Bar Chart – Pass/Fail/Skip over time
      new Chart(document.getElementById("barChart").getContext("2d"), {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Passed",
              data: passed,
              backgroundColor: "#198754"
            },
            {
              label: "Failed",
              data: failed,
              backgroundColor: "#dc3545"
            },
            {
              label: "Skipped",
              data: skipped,
              backgroundColor: "#ffc107"
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "Test Outcomes Over Time" }
          }
        }
      });

      // Line Chart – Total & Passed trend
      new Chart(document.getElementById("lineChart").getContext("2d"), {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Total Tests",
              data: total,
              borderColor: "#0d6efd",
              fill: false
            },
            {
              label: "Passed Tests",
              data: passed,
              borderColor: "#198754",
              fill: false
            },
            {
              label: "Failed Tests",
              data: failed,
              borderColor: "#dc3545",
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: "top" },
            title: { display: true, text: "Execution Trend Line" }
          }
        }
      });

      // Pie Chart – Latest run distribution
      const last = history[history.length - 1];
      new Chart(document.getElementById("pieChart").getContext("2d"), {
        type: "pie",
        data: {
          labels: ["Passed", "Failed", "Skipped"],
          datasets: [{
            data: [last.passed, last.failed, last.skipped],
            backgroundColor: ["#198754", "#dc3545", "#ffc107"]
          }]
        },
        options: {
          responsive: true,
          plugins: {
            title: { display: true, text: "Latest Run Distribution" }
          }
        }
      });
    });
}




