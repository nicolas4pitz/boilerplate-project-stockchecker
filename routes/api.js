'use strict';

module.exports = function (app) {
  var likes = {}
  var ips = {} // Rastreia IPs que já deram like
  
  function getLikes(symbol, shouldLike = false, ip) {
    const key = String(symbol).toUpperCase();
    
    if (shouldLike && ip) {
      // Verifica se este IP já deu like neste stock
      const ipKey = `${ip}-${key}`;
      if (!ips[ipKey]) {
        // Primeiro like deste IP para este stock
        if(likes[key]){
          likes[key] += 1;
        } else{
          likes[key] = 1;
        }
        ips[ipKey] = true; // Marca que este IP já deu like
      }
    }
    
    return likes[key] || 0;
  }

  app.route('/api/stock-prices').get(async function (req, res){
      const stock = req.query.stock;
      const shouldLike = req.query.like === 'true';
      const ip = req.connection.remoteAddress || req.socket.remoteAddress || req.ip;
      const stocks = Array.isArray(req.query.stock) ? req.query.stock : [req.query.stock];
      
      if(stocks.length === 2){
        try {
          const response1 = await fetch(`https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${stocks[0]}/quote`);
          const response2 = await fetch(`https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${stocks[1]}/quote`);
          const data1 = await response1.json()
          const data2 = await response2.json()
          
          const likes1 = getLikes(data1.symbol, shouldLike, ip);
          const likes2 = getLikes(data2.symbol, shouldLike, ip);
          
          res.json({
            "stockData": [{
              "stock": data1.symbol,
              "price": data1.latestPrice,
              "rel_likes": likes1 - likes2
            },{
              "stock": data2.symbol,
              "price": data2.latestPrice,
              "rel_likes": likes2 - likes1
            }]
          });
        } catch (error) {
          res.status(404).json({error: "external source"})
        }
      }
      else if(stock){
        try {
          const response = await fetch(`https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${stock}/quote`);
          const data = await response.json()
          
          res.json({
            "stockData": {
              "stock": data.symbol,
              "price": data.latestPrice,
              "likes": getLikes(data.symbol, shouldLike, ip)
            }
          });
        } catch (error) {
          res.status(404).json({error: "external source"})
        }
      }
    });
};
