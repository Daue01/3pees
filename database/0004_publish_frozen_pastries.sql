UPDATE products
SET stock=10, status='published', updated_at=CURRENT_TIMESTAMP
WHERE id IN (
  'frozen-meat-pie-150g',
  'frozen-chicken-pie-150g',
  'frozen-fish-pie-150g',
  'frozen-beef-samosa-40g',
  'frozen-vegetable-spring-roll-50g'
);
