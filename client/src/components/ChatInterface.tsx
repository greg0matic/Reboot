json');
    let mainContent = message.content;
    let metricsData = null;
    let remainingContent = '';

    if (parts.length > 1) {
      // First part is the text before the JSON
      mainContent = parts[0];

      // Find the end of JSON and any remaining content
      const afterJsonParts = parts[1].split('