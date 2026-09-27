// Finance page: payment calculator. /finance?price=16990 starts it at that car's price.
initCalc(+new URLSearchParams(location.search).get("price"));
