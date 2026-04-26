function generateHTML(ux) {
    let html = "<form>\n";
  
    ux.fields.forEach((field) => {
      html += `<label>${field.label}</label>\n`;
  
      if (field.type === "select") {
        html += `<select>\n`;
        field.options.forEach(opt => {
          html += `<option>${opt}</option>\n`;
        });
        html += `</select>\n`;
      } else {
        html += `<input type="${field.type}"`;
  
        if (field.required) html += " required";
        if (field.minLength) html += ` minlength="${field.minLength}"`;
  
        html += ">\n";
      }
  
      html += "<br>\n";
    });
  
    html += "<button type='submit'>Submit</button>\n</form>";
  
    return html;
  }
  
  module.exports = generateHTML;