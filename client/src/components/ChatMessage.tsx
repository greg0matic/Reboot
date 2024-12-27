json');

  if (parts.length === 1) {
    return <p className="whitespace-pre-wrap">{content}</p>;
  }

  const components = [];
  let lastIndex = 0;

  for (let i = 0; i < parts.length; i++) {
    // Add text content before JSON block
    if (i === 0 && parts[i].trim()) {
      components.push(
        <p key={`text-${i}`} className="whitespace-pre-wrap">
          {parts[i]}
        </p>
      );
    } else if (i > 0) {
      // Handle JSON block and any following text
      const [jsonStr, ...remainingText] = parts[i].split('