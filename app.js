function getAll() {
  var savedText = localStorage.getItem("tx");

  if (savedText == null) {
    return [];
  }

  try {
    var entries = JSON.parse(savedText);

    if (entries == null) {
      return [];
    }

    return entries;
  } catch (error) {
    return [];
  }
}

function saveAll(entries) {
  localStorage.setItem("tx", JSON.stringify(entries));
}

function addEntry(entry) {
  var entries = getAll();

  entry.id = Date.now();
  entries.push(entry);
  saveAll(entries);
}

function deleteEntry(id) {
  var entries = getAll();
  var keptEntries = [];

  for (var i = 0; i < entries.length; i++) {
    if (entries[i].id != id) {
      keptEntries.push(entries[i]);
    }
  }

  saveAll(keptEntries);
}

function centsFromAmount(amountText) {
  var amount = parseFloat(amountText);
  return Math.round(amount * 100);
}

function formatMoney(cents) {
  var shillings = cents / 100;
  return "KSh " + shillings.toFixed(2);
}

function makeNavigation() {
  var header = document.querySelector("#site-header");

  if (header == null) {
    return;
  }

  var pageName = location.pathname.split("/").pop();

  if (pageName == "") {
    pageName = "index.html";
  }

  var nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Main navigation");

  var pages = [
    { file: "index.html", label: "The Ledger" },
    { file: "add.html", label: "New entry" },
    { file: "history.html", label: "History" },
    { file: "categories.html", label: "Where it went" },
    { file: "about.html", label: "About" }
  ];

  for (var i = 0; i < pages.length; i++) {
    var page = pages[i];
    var link = document.createElement("a");

    link.href = page.file;
    link.textContent = page.label;

    if (page.file == pageName) {
      link.className = "active";
      link.setAttribute("aria-current", "page");
    }

    nav.appendChild(link);
  }

  header.appendChild(nav);
}

function getTotals(entries) {
  var income = 0;
  var expenses = 0;

  for (var i = 0; i < entries.length; i++) {
    if (entries[i].type == "income") {
      income = income + entries[i].amountCents;
    }

    if (entries[i].type == "expense") {
      expenses = expenses + entries[i].amountCents;
    }
  }

  return {
    income: income,
    expenses: expenses,
    balance: income - expenses
  };
}

function makeTextCell(text) {
  var cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function makeTable(entries, showDeleteButton) {
  var table = document.createElement("table");
  table.className = "ledger-table";

  var head = document.createElement("thead");
  var headRow = document.createElement("tr");
  var headingNames = ["Date", "Note", "Category", "Amount", ""];

  for (var h = 0; h < headingNames.length; h++) {
    var heading = document.createElement("th");
    heading.textContent = headingNames[h];
    headRow.appendChild(heading);
  }

  head.appendChild(headRow);
  table.appendChild(head);

  var body = document.createElement("tbody");

  for (var i = 0; i < entries.length; i++) {
    var entry = entries[i];
    var row = document.createElement("tr");

    row.appendChild(makeTextCell(entry.date));

    if (entry.note == "" || entry.note == null) {
      row.appendChild(makeTextCell("—"));
    } else {
      row.appendChild(makeTextCell(entry.note));
    }

    row.appendChild(makeTextCell(entry.category));

    var amountCell = document.createElement("td");
    amountCell.className = "amount num " + entry.type;

    if (entry.type == "expense") {
      amountCell.textContent = "−" + formatMoney(entry.amountCents);
    } else {
      amountCell.textContent = "+" + formatMoney(entry.amountCents);
    }

    row.appendChild(amountCell);

    if (showDeleteButton) {
      var actionCell = document.createElement("td");
      var deleteButton = document.createElement("button");

      deleteButton.type = "button";
      deleteButton.className = "delete-button";
      deleteButton.setAttribute("data-id", entry.id);
      deleteButton.setAttribute("aria-label", "Delete entry");
      deleteButton.textContent = "×";

      actionCell.appendChild(deleteButton);
      row.appendChild(actionCell);
    }

    body.appendChild(row);
  }

  table.appendChild(body);
  return table;
}

function showEmptyMessage(container, message) {
  container.innerHTML = "";

  var paragraph = document.createElement("p");
  paragraph.className = "empty";
  paragraph.textContent = message;
  container.appendChild(paragraph);
}

function renderDashboard() {
  var entries = getAll();
  var totals = getTotals(entries);

  var balance = document.querySelector("#balance");
  var income = document.querySelector("#income");
  var expenses = document.querySelector("#expenses");
  var recent = document.querySelector("#recent");

  if (balance != null) {
    balance.textContent = formatMoney(totals.balance);
  }

  if (income != null) {
    income.textContent = formatMoney(totals.income);
  }

  if (expenses != null) {
    expenses.textContent = formatMoney(totals.expenses);
  }

  if (recent == null) {
    return;
  }

  if (entries.length == 0) {
    showEmptyMessage(recent, "Nothing written down yet.");
    return;
  }

  entries.sort(function (a, b) {
    if (a.date < b.date) {
      return 1;
    }

    if (a.date > b.date) {
      return -1;
    }

    return 0;
  });

  var recentEntries = entries.slice(0, 5);
  recent.innerHTML = "";
  recent.appendChild(makeTable(recentEntries, false));
}

function renderAddForm() {
  var form = document.querySelector("#transaction-form");

  if (form == null) {
    return;
  }

  var dateInput = document.querySelector("#date");
  dateInput.value = new Date().toISOString().slice(0, 10);

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var amountInput = document.querySelector("#amount");
    var categoryInput = document.querySelector("#category");
    var noteInput = document.querySelector("#note");
    var error = document.querySelector("#form-error");

    var typeInput = document.querySelector("input[name='type']:checked");
    var amountCents = centsFromAmount(amountInput.value);

    if (typeInput == null || amountCents <= 0 || categoryInput.value == "" || dateInput.value == "") {
      error.textContent = "Please complete every required field with a valid amount.";
      return;
    }

    var entry = {
      type: typeInput.value,
      amountCents: amountCents,
      category: categoryInput.value,
      date: dateInput.value,
      note: noteInput.value.trim()
    };

    addEntry(entry);

    form.reset();
    dateInput.value = new Date().toISOString().slice(0, 10);
    error.textContent = "Entry saved.";
  });
}

function renderHistory() {
  var historyBox = document.querySelector("#history");
  var categoryFilter = document.querySelector("#filter-category");
  var typeFilter = document.querySelector("#filter-type");

  if (historyBox == null || categoryFilter == null || typeFilter == null) {
    return;
  }

  var entries = getAll();
  var categoryNames = [];

  for (var i = 0; i < entries.length; i++) {
    var category = entries[i].category;

    if (categoryNames.indexOf(category) == -1) {
      categoryNames.push(category);
    }
  }

  categoryNames.sort();

  for (var c = 0; c < categoryNames.length; c++) {
    var option = document.createElement("option");
    option.value = categoryNames[c];
    option.textContent = categoryNames[c];
    categoryFilter.appendChild(option);
  }

  function drawHistory() {
    var allEntries = getAll();
    var selectedEntries = [];

    for (var i = 0; i < allEntries.length; i++) {
      var entry = allEntries[i];
      var categoryMatches = categoryFilter.value == "all" || entry.category == categoryFilter.value;
      var typeMatches = typeFilter.value == "all" || entry.type == typeFilter.value;

      if (categoryMatches && typeMatches) {
        selectedEntries.push(entry);
      }
    }

    selectedEntries.sort(function (a, b) {
      if (a.date < b.date) {
        return 1;
      }

      if (a.date > b.date) {
        return -1;
      }

      return 0;
    });

    historyBox.innerHTML = "";

    if (selectedEntries.length == 0) {
      showEmptyMessage(historyBox, "No entries match these filters.");
    } else {
      historyBox.appendChild(makeTable(selectedEntries, true));
    }
  }

  categoryFilter.addEventListener("change", drawHistory);
  typeFilter.addEventListener("change", drawHistory);

  historyBox.addEventListener("click", function (event) {
    var button = event.target.closest(".delete-button");

    if (button == null) {
      return;
    }

    deleteEntry(Number(button.getAttribute("data-id")));
    drawHistory();
  });

  drawHistory();
}

function renderCategories() {
  var box = document.querySelector("#category-bars");

  if (box == null) {
    return;
  }

  var entries = getAll();
  var categoryTotals = {};

  for (var i = 0; i < entries.length; i++) {
    var entry = entries[i];

    if (entry.type == "expense") {
      if (categoryTotals[entry.category] == null) {
        categoryTotals[entry.category] = 0;
      }

      categoryTotals[entry.category] = categoryTotals[entry.category] + entry.amountCents;
    }
  }

  var categories = [];

  for (var categoryName in categoryTotals) {
    categories.push({
      name: categoryName,
      cents: categoryTotals[categoryName]
    });
  }

  categories.sort(function (a, b) {
    return b.cents - a.cents;
  });

  box.innerHTML = "";

  if (categories.length == 0) {
    showEmptyMessage(box, "No money-out entries yet.");
    return;
  }

  var largestAmount = categories[0].cents;

  for (var c = 0; c < categories.length; c++) {
    var category = categories[c];
    var row = document.createElement("div");
    row.className = "category-row";

    var name = document.createElement("span");
    name.textContent = category.name;

    var track = document.createElement("div");
    track.className = "bar-track";

    var bar = document.createElement("div");
    bar.className = "bar";

    var percent = (category.cents / largestAmount) * 100;
    bar.style.width = percent + "%";

    track.appendChild(bar);

    var amount = document.createElement("span");
    amount.className = "num";
    amount.textContent = formatMoney(category.cents);

    row.appendChild(name);
    row.appendChild(track);
    row.appendChild(amount);
    box.appendChild(row);
  }
}

function renderAbout() {
  var loadButton = document.querySelector("#load-sample");
  var resetButton = document.querySelector("#reset-data");

  if (loadButton != null) {
    loadButton.addEventListener("click", function () {
      var sampleEntries = [
        { id: 1700000000001, type: "income", amountCents: 320000, category: "Salary", date: "2026-11-28", note: "Monthly pay" },
        { id: 1700000000002, type: "expense", amountCents: 120000, category: "Rent", date: "2026-12-01", note: "December rent" },
        { id: 1700000000003, type: "expense", amountCents: 4650, category: "Food", date: "2026-12-04", note: "Groceries" },
        { id: 1700000000004, type: "expense", amountCents: 2800, category: "Transport", date: "2026-12-05", note: "Bus pass" },
        { id: 1700000000005, type: "expense", amountCents: 9400, category: "Utilities", date: "2026-12-06", note: "Power bill" }
      ];

      saveAll(sampleEntries);
      loadButton.textContent = "Sample data loaded";
    });
  }

  if (resetButton != null) {
    resetButton.addEventListener("click", function () {
      saveAll([]);
      resetButton.textContent = "Data reset";
    });
  }
}

makeNavigation();

var pageName = location.pathname.split("/").pop();

if (pageName == "" || pageName == "index.html") {
  renderDashboard();
}

if (pageName == "add.html") {
  renderAddForm();
}

if (pageName == "history.html") {
  renderHistory();
}

if (pageName == "categories.html") {
  renderCategories();
}

if (pageName == "about.html") {
  renderAbout();
}
