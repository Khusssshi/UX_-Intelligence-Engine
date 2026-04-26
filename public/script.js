function renderUXAnalysis(items) {
  const analysisList = document.getElementById("analysisList");
  if (!analysisList) {
    return;
  }

  analysisList.innerHTML = "";

  items.forEach((item) => {
    const row = document.createElement("li");
    row.className = "analysis-item " + item.severity;
    row.textContent = `${item.icon} ${item.message}`;
    analysisList.appendChild(row);
  });
}

function renderSuggestions(suggestions) {
  const suggestionsList = document.getElementById("suggestionsList");
  const applyBtn = document.getElementById("applySuggestionsBtn");

  if (!suggestionsList) {
    return;
  }

  suggestionsList.innerHTML = "";

  if (!suggestions || suggestions.length === 0) {
    const row = document.createElement("li");
    row.className = "suggestion-item success";
    row.textContent = "✅ No suggestions needed.";
    suggestionsList.appendChild(row);
    if (applyBtn) {
      applyBtn.disabled = true;
    }
    return;
  }

  suggestions.forEach((suggestion) => {
    const row = document.createElement("li");
    row.className = "suggestion-item";
    row.textContent = `✔ ${suggestion.message}`;
    suggestionsList.appendChild(row);
  });

  if (applyBtn) {
    applyBtn.disabled = false;
  }
}

function uniqueStrings(values) {
  return [...new Set((Array.isArray(values) ? values : []).filter(Boolean))];
}

function analyzeUX(ux) {
  const findings = [];
  const fields = Array.isArray(ux?.fields) ? ux.fields : [];

  if (fields.length === 0) {
    findings.push({
      severity: "error",
      icon: "❌",
      message: "No fields provided"
    });
    return findings;
  }

  const hasPasswordField = fields.some((field) => field?.type === "password");
  const hasPasswordConfirm = fields.some((field) => {
    const label = (field?.label || "").toLowerCase();
    return field?.type === "password" && label.includes("confirm");
  });

  fields.forEach((field) => {
    const label = (field?.label || "").toLowerCase();

    if (label.includes("email") && field?.type !== "email") {
      findings.push({
        severity: "error",
        icon: "❌",
        message: "Email field missing validation"
      });
    }

    if (field?.type === "password" && (!field.minLength || field.minLength < 6)) {
      findings.push({
        severity: "warning",
        icon: "⚠️",
        message: "Password too weak"
      });
    }
  });

  if (hasPasswordField && !hasPasswordConfirm) {
    findings.push({
      severity: "error",
      icon: "❌",
      message: "No confirmation field"
    });
  }

  if (findings.length === 0) {
    findings.push({
      severity: "success",
      icon: "✅",
      message: "No major UX issues found"
    });
  }

  return findings;
}

function buildSuggestions(ux) {
  const suggestions = [];
  const fields = Array.isArray(ux?.fields) ? ux.fields : [];

  if (fields.length === 0) {
    return suggestions;
  }

  const hasPasswordField = fields.some((field) => field?.type === "password");
  const hasConfirmField = fields.some((field) => {
    const label = (field?.label || "").toLowerCase();
    return field?.type === "password" && label.includes("confirm");
  });

  fields.forEach((field, index) => {
    const label = (field?.label || "").toLowerCase();

    if (label.includes("email") && field?.type !== "email") {
      suggestions.push({
        id: `email-type-${index}`,
        action: "setType",
        fieldIndex: index,
        value: "email",
        message: "Use type=email for email field"
      });
    }

    if (label.includes("email") && field?.required !== true) {
      suggestions.push({
        id: `email-required-${index}`,
        action: "setRequired",
        fieldIndex: index,
        value: true,
        message: "Add required=true for email"
      });
    }

    if (field?.type === "password" && (!field.minLength || field.minLength < 8)) {
      suggestions.push({
        id: `password-min-${index}`,
        action: "setMinLength",
        fieldIndex: index,
        value: 8,
        message: "Add minLength=8 for password"
      });
    }

    if (field?.type === "password" && field?.required !== true) {
      suggestions.push({
        id: `password-required-${index}`,
        action: "setRequired",
        fieldIndex: index,
        value: true,
        message: "Add required=true for password"
      });
    }

    if (field?.type === "select" && (!Array.isArray(field.options) || field.options.length === 0)) {
      suggestions.push({
        id: `select-options-${index}`,
        action: "setOptions",
        fieldIndex: index,
        value: ["Option 1", "Option 2"],
        message: `Add options for select field "${field.label || "Select"}"`
      });
    }

    if ((label.includes("phone") || label.includes("mobile") || label.includes("tel")) && field?.type !== "tel") {
      suggestions.push({
        id: `phone-type-${index}`,
        action: "setType",
        fieldIndex: index,
        value: "tel",
        message: "Use type=tel for phone-like field"
      });
    }
  });

  if (hasPasswordField && !hasConfirmField) {
    suggestions.push({
      id: "add-confirm-password",
      action: "addConfirmPassword",
      message: "Add confirm password field"
    });
  }

  return suggestions;
}

function applySuggestionsToUX(ux, suggestions) {
  const nextUX = {
    ...ux,
    fields: Array.isArray(ux?.fields) ? ux.fields.map((field) => ({ ...field })) : []
  };

  suggestions.forEach((suggestion) => {
    if (suggestion.action === "addConfirmPassword") {
      const alreadyExists = nextUX.fields.some((field) => {
        const label = (field?.label || "").toLowerCase();
        return field?.type === "password" && label.includes("confirm");
      });

      if (!alreadyExists) {
        nextUX.fields.push({
          label: "Confirm Password",
          type: "password",
          required: true,
          minLength: 8
        });
      }
      return;
    }

    const field = nextUX.fields[suggestion.fieldIndex];
    if (!field) {
      return;
    }

    if (suggestion.action === "setType") {
      field.type = suggestion.value;
    }

    if (suggestion.action === "setRequired") {
      field.required = suggestion.value;
    }

    if (suggestion.action === "setMinLength") {
      field.minLength = Math.max(Number(field.minLength) || 0, suggestion.value);
    }

    if (suggestion.action === "setOptions") {
      if (!Array.isArray(field.options) || field.options.length === 0) {
        field.options = [...suggestion.value];
      }
    }
  });

  return nextUX;
}

function updateUXAnalysisFromText(text) {
  if (!text || !text.trim()) {
    renderUXAnalysis([
      {
        severity: "info",
        icon: "ℹ️",
        message: "Paste or generate UX JSON to view analysis."
      }
    ]);
    renderSuggestions([]);
    return null;
  }

  try {
    const ux = JSON.parse(text);
    renderUXAnalysis(analyzeUX(ux));
    renderSuggestions(buildSuggestions(ux));
    return ux;
  } catch (error) {
    renderUXAnalysis([
      {
        severity: "warning",
        icon: "⚠️",
        message: "Unable to analyze until JSON is valid."
      }
    ]);
    renderSuggestions([
      {
        id: "fix-json",
        message: "Fix invalid JSON syntax before applying suggestions"
      }
    ]);
    return null;
  }
}

async function applySuggestions() {
  const inputEl = document.getElementById("input");
  if (!inputEl) {
    return;
  }

  let ux;
  try {
    ux = JSON.parse(inputEl.value);
  } catch (error) {
    showToast("Fix JSON before applying suggestions", "error");
    updateUXAnalysisFromText(inputEl.value);
    return;
  }

  const suggestions = buildSuggestions(ux);
  if (suggestions.length === 0) {
    showToast("No suggestions to apply", "success");
    return;
  }

  const updatedUX = applySuggestionsToUX(ux, suggestions);
  inputEl.value = JSON.stringify(updatedUX, null, 2);
  updateUXAnalysisFromText(inputEl.value);
  showToast("Suggestions applied", "success");
  await generate();
}

async function generateFromScreenshot() {
  const screenshotInput = document.getElementById("screenshotInput");
  const screenshotBtn = document.getElementById("screenshotBtn");
  const output = document.getElementById("output");
  const input = document.getElementById("input");

  const file = screenshotInput?.files?.[0];
  if (!file) {
    showToast("Select an image first", "error");
    return;
  }

  try {
    screenshotBtn.disabled = true;
    screenshotBtn.textContent = "Extracting...";
    output.textContent = "Extracting UX JSON from screenshot...";

    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch("/upload", {
      method: "POST",
      body: formData
    });

    const data = await res.json();

    if (data.status === "error") {
      const errors = uniqueStrings(data.errors);

      if (data.ux && input) {
        input.value = JSON.stringify(data.ux, null, 2);
        updateUXAnalysisFromText(input.value);
      } else {
        updateUXAnalysisFromText(input?.value || "");
      }

      output.innerHTML = "<span style='color:#be123c'>" + errors.join("<br>") + "</span>";
      showToast("Screenshot extraction failed", "error");
      return;
    }

    input.value = JSON.stringify(data.ux, null, 2);
    updateUXAnalysisFromText(input.value);
    output.textContent = "UX JSON extracted and validated. Click Generate to build preview.";
    showToast("Screenshot converted to JSON", "success");
  } catch (err) {
    output.textContent = "Error: " + err.message;
    showToast("Upload failed", "error");
  } finally {
    screenshotBtn.disabled = false;
    screenshotBtn.textContent = "Generate from Screenshot";
  }
}

async function generate() {
  const output = document.getElementById("output");
  const preview = document.getElementById("preview");
  const generateBtn = document.getElementById("generateBtn");
  const inputEl = document.getElementById("input");

  try {
    const input = inputEl.value;
    const parsedUX = updateUXAnalysisFromText(input);
    generateBtn.disabled = true;
    generateBtn.textContent = "Generating...";
    output.textContent = "Generating...";

    const res = await fetch("/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: input
    });

    const data = await res.json();

    if (data.status === "error") {
      const errors = uniqueStrings(data.errors);
      output.innerHTML =
        "<span style='color:#be123c'>" + errors.join("<br>") + "</span>";

      if (parsedUX) {
        const findings = analyzeUX(parsedUX);
        const backendFindings = errors.map((message) => ({
          severity: "error",
          icon: "❌",
          message
        }));
        renderUXAnalysis([...findings, ...backendFindings]);
      } else {
        renderUXAnalysis([
          {
            severity: "error",
            icon: "❌",
            message: errors[0] || "Critical Error Found"
          }
        ]);
      }

      renderSuggestions(parsedUX ? buildSuggestions(parsedUX) : []);
      preview.srcdoc = "";
      showToast("Validation failed", "error");
    } else {
      output.textContent = data.html;
      preview.srcdoc = data.html;
      showToast("Form generated", "success");
    }
  } catch (err) {
    output.textContent = "Error: " + err.message;
    showToast("Request failed", "error");
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate";
  }
}

async function copyCode() {
  const text = document.getElementById("output").innerText;

  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard", "success");
  } catch (err) {
    showToast("Copy failed: " + err.message, "error");
  }
}

function showToast(message, type) {
  const toastContainer = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast " + (type || "");
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2400);
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  updateThemeToggleButton(isDark);
}

function updateThemeToggleButton(isDark) {
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  if (!themeToggleBtn) {
    return;
  }

  themeToggleBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
}

function initializeTheme() {
  const storedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const useDarkTheme = storedTheme ? storedTheme === "dark" : prefersDark;

  document.body.classList.toggle("dark", useDarkTheme);
  updateThemeToggleButton(useDarkTheme);
}

const inputEl = document.getElementById("input");
if (inputEl) {
  inputEl.addEventListener("input", () => {
    updateUXAnalysisFromText(inputEl.value);
  });
}

updateUXAnalysisFromText(inputEl ? inputEl.value : "");
initializeTheme();