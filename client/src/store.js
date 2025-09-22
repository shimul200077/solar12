
//store
//array of booorowers


const store = [] // Remove hardcoded inventory data - should be fetched from database

const status =['pending', 'delivered', 'returned']

const lenders = [] // Remove hardcoded lender data - should be fetched from database

const gpsLenders = lenders.filter((lender) => lender.type === 'gps')
const mistnetLenders = lenders.filter((lender) => lender.type === 'mistnet')
const cameraLenders = lenders.filter((lender) => lender.type === 'binocular')

let availableGps = 0
for(let i = 0; i< gpsLenders.length; i++) {
    availableGps  += gpsLenders[i].quantity
}

