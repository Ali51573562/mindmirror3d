const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR GU VI AS MP AA AE AP'.split(' ')
function cleanAddress(input){
 const address={country:'US'}
 if(input?.country!=='US')return null
 for(const field of ['name','line1','line2','city','state','postal_code']){
   const value=input[field]??''
   if(typeof value!=='string'||value.length>100||(!value.trim()&&field!=='line2'))return null
   address[field]=value.trim()
 }
 if(!states.includes(address.state)||!/^\d{5}(-\d{4})?$/.test(address.postal_code))return null
 return address
}
module.exports={states,cleanAddress}
