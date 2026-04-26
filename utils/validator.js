function validateUX(ux) {
    let errors = [];
  
    if (!ux.fields || ux.fields.length === 0) {
      errors.push("No fields provided");
    }
  
    ux.fields.forEach((field) => {
      if (!field.label || !field.type) {
        errors.push("Each field must have label and type");
      }
  
      // Email validation
      if (field.label.toLowerCase().includes("email") && field.type !== "email") {
        errors.push("Email field must be type 'email'");
      }
  
      // Select validation
      if (field.type === "select") {
        if (!field.options || field.options.length === 0) {
          errors.push(`Select field "${field.label}" must have options`);
        }
      }
  
      // Password validation
      if (field.type === "password") {
        if (!field.minLength || field.minLength < 6) {
          errors.push("Password must have minLength >= 6");
        }
      }
    });

    return [...new Set(errors)];
  }
  
  module.exports = validateUX;