json\n');
    if (parts.length === 1) {
      return <p className="whitespace-pre-wrap">{message.content}</p>;
    }

    let mainContent = parts[0];
    const nutritionMetrics = parseNutritionPayload(message.content);

    // Find any remaining content after the JSON block
    const remainingContent = parts[1].split('\n