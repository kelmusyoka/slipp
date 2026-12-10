-- Global default categories (business_id null). Copied per-business on signup by the app layer.
insert into categories (business_id, name, color, icon, is_default) values
  (null, 'Groceries',  '#F2641E', 'cart',     true),
  (null, 'Fuel',       '#2F6BD6', 'fuel',     true),
  (null, 'Utilities',  '#B5760B', 'bolt',     true),
  (null, 'Meals',      '#17A673', 'utensils', true),
  (null, 'Office',     '#7C5CFC', 'briefcase',true),
  (null, 'Transport',  '#E0477B', 'car',      true),
  (null, 'Rent',       '#0E9AA7', 'home',     true),
  (null, 'Other',      '#8A877F', 'tag',      true);
