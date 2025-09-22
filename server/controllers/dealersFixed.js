import DealerModel from '../models/DealerModel.js'
import DealerPricingModel from '../models/DealerPricingModel.js'
import OrderModel from '../models/OrderModel.js'
import QuotationModel from '../models/QuotationModel.js'

// Get all dealers
export const getDealers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query
    const filter = {}
    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { dealerCode: { $regex: search, $options: 'i' } }
      ]
    }
    if (status) filter.status = status

    const dealers = await DealerModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))

    const total = await DealerModel.countDocuments(filter)

    return res.status(200).json({
      success: true,
      data: dealers,
      pagination: {
        current: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total
      }
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Get dealer by ID
export const getDealerById = async (req, res) => {
  try {
    const dealer = await DealerModel.findById(req.params.id)
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })

    const orders = await OrderModel.find({ 'dealer.email': dealer.email })
      .populate('customer', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(10)

    const quotations = await QuotationModel.find({ 'dealer.email': dealer.email })
      .populate('customer', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(10)

    return res.status(200).json({ success: true, data: { dealer, recentOrders: orders, recentQuotations: quotations } })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Create new dealer
export const createDealer = async (req, res) => {
  try {
    const dealerData = { ...req.body, createdBy: req.user?.id || 'system' }
    const dealer = new DealerModel(dealerData)
    await dealer.save()
    return res.status(201).json({ success: true, message: 'Dealer created successfully', data: dealer })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}

// Update dealer
export const updateDealer = async (req, res) => {
  try {
    const dealer = await DealerModel.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    )
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })
    return res.status(200).json({ success: true, message: 'Dealer updated successfully', data: dealer })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}

// Delete dealer
export const deleteDealer = async (req, res) => {
  try {
    const dealer = await DealerModel.findByIdAndDelete(req.params.id)
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })
    return res.status(200).json({ success: true, message: 'Dealer deleted successfully' })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Get dealer statistics
export const getDealerStats = async (req, res) => {
  try {
    const totalDealers = await DealerModel.countDocuments()
    const activeDealers = await DealerModel.countDocuments({ status: 'Active' })
    const supplierCount = await DealerModel.countDocuments({ dealerType: 'Supplier' })
    const distributorCount = await DealerModel.countDocuments({ dealerType: 'Distributor' })
    const manufacturerCount = await DealerModel.countDocuments({ dealerType: 'Manufacturer' })

    const creditStats = await DealerModel.aggregate([
      { $group: { _id: null, totalCreditLimit: { $sum: '$creditLimit' }, avgCreditLimit: { $avg: '$creditLimit' } } }
    ])

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalDealers,
          activeDealers,
          supplierCount,
          distributorCount,
          manufacturerCount,
          totalCreditLimit: creditStats[0]?.totalCreditLimit || 0,
          avgCreditLimit: Math.round(creditStats[0]?.avgCreditLimit || 0)
        }
      }
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Get dealer pricing history
export const getDealerPricingHistory = async (req, res) => {
  try {
    const { dealerEmail } = req.params
    const { page = 1, limit = 10 } = req.query

    const history = await DealerPricingModel.find({ 'dealer.email': dealerEmail })
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))

    const total = await DealerPricingModel.countDocuments({ 'dealer.email': dealerEmail })

    return res.status(200).json({ success: true, data: history, pagination: { current: Number(page), pages: Math.ceil(total / Number(limit)), total } })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Update dealer status
export const updateDealerStatus = async (req, res) => {
  try {
    const { status } = req.body
    const dealer = await DealerModel.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: new Date() },
      { new: true }
    )
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })
    return res.status(200).json({ success: true, message: `Dealer status updated to ${status}`, data: dealer })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}

// Add a brand line to a dealer
export const addDealerBrand = async (req, res) => {
  try {
    const { id } = req.params
    const brandPayload = req.body || {}
    if (!brandPayload.brand) {
      return res.status(400).json({ success: false, message: 'Brand is required' })
    }

    const dealer = await DealerModel.findById(id)
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })

    dealer.brands.push({
      brand: brandPayload.brand,
      category: brandPayload.category,
      item: brandPayload.item,
      cost: brandPayload.cost,
      unit: brandPayload.unit,
      currency: brandPayload.currency,
      notes: brandPayload.notes,
      status: brandPayload.status || 'Active'
    })

    await dealer.save()

    // Return the newly added brand (last element)
    const newBrand = dealer.brands[dealer.brands.length - 1]
    return res.status(201).json({ success: true, message: 'Brand line added', data: newBrand })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}

// Update a brand line of a dealer
export const updateDealerBrand = async (req, res) => {
  try {
    const { id, brandId } = req.params
    const updates = req.body || {}

    const dealer = await DealerModel.findById(id)
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })

    const brandDoc = dealer.brands.id(brandId)
    if (!brandDoc) return res.status(404).json({ success: false, message: 'Brand line not found' })

    // Apply allowed updates
    const fields = ['brand', 'category', 'item', 'cost', 'unit', 'currency', 'notes', 'status']
    fields.forEach((f) => {
      if (typeof updates[f] !== 'undefined') brandDoc[f] = updates[f]
    })

    await dealer.save()
    return res.status(200).json({ success: true, message: 'Brand line updated', data: brandDoc })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}

// Delete a brand line from a dealer
export const deleteDealerBrand = async (req, res) => {
  try {
    const { id, brandId } = req.params

    const dealer = await DealerModel.findById(id)
    if (!dealer) return res.status(404).json({ success: false, message: 'Dealer not found' })

    const brandDoc = dealer.brands.id(brandId)
    if (!brandDoc) return res.status(404).json({ success: false, message: 'Brand line not found' })

    brandDoc.remove()
    await dealer.save()

    return res.status(200).json({ success: true, message: 'Brand line deleted' })
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message })
  }
}
