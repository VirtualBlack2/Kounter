// Prices are stored in cents. These are sample menu prices, not API prices.
(function(root) {
  const catalog = {
    TAX_RATE: 0.0625, // Demo setting; change for your project.
    menu: [
      {id:'burger', name:'House burger', category:'Burgers', description:'Beef, cheddar, lettuce & house sauce', price:1095, symbol:'burger'},
      {id:'chicken', name:'Crispy chicken', category:'Burgers', description:'Crispy chicken, slaw & pickles', price:995, symbol:'burger'},
      {id:'veggie', name:'Garden burger', category:'Burgers', description:'Veggie patty, tomato & greens', price:995, symbol:'burger'},
      {id:'pizza', name:'Margherita pizza', category:'Mains', description:'Mozzarella, tomato & fresh basil', price:1295, symbol:'pizza'},
      {id:'pasta', name:'Tomato pasta', category:'Mains', description:'Penne, slow-cooked tomato & herbs', price:1195, symbol:'plate'},
      {id:'salad', name:'Garden salad', category:'Mains', description:'Mixed greens & lemon dressing', price:850, symbol:'salad'},
      {id:'fries', name:'Golden fries', category:'Sides', description:'Crispy fries with sea salt', price:395, symbol:'fries'},
      {id:'rings', name:'Onion rings', category:'Sides', description:'Golden battered onion rings', price:450, symbol:'rings'},
      {id:'cola', name:'Classic cola', category:'Drinks', description:'Chilled · 330 ml', price:250, symbol:'drink'},
      {id:'lemon', name:'Lemonade', category:'Drinks', description:'Fresh lemon · served over ice', price:350, symbol:'drink'},
      {id:'water', name:'Bottled water', category:'Drinks', description:'Still water · 500 ml', price:200, symbol:'drink'},
      {id:'cookie', name:'Chocolate cookie', category:'Desserts', description:'Baked fresh · chocolate chunks', price:295, symbol:'cookie'}
    ]
  };
  if (typeof module !== 'undefined') module.exports = catalog;
  else root.POS_CATALOG = catalog;
})(typeof window !== 'undefined' ? window : globalThis);
