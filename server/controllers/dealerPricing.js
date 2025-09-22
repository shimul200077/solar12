import express from 'express'
import mongoose from 'mongoose'
import DealerPricingModel from '../models/DealerPricingModel.js'

// Get all dealer pricing records
export const getAllDealerPricing = async (req, res) => {
    try {
        const pricingRecords = await DealerPricingModel.find({}).sort({ createdAt: -1 });
        res.status(200).json({ data: pricingRecords });
    } catch (error) {
        res.status(404).json({ message: error.message });
    }
}

// Get dealer pricing by dealer ID
export const getDealerPricingByDealer = async (req, res) => {
    const { dealerId } = req.query;
    try {
        const pricingRecords = await DealerPricingModel.find({ dealerId: dealerId });
        res.status(200).json({ data: pricingRecords });
    } catch (error) {
        res.status(404).json({ message: error.message });
    }
}

// Create new dealer pricing record
export const createDealerPricing = async (req, res) => {
    const pricingData = req.body;
    
    // Calculate total costs
    const realTotal = Object.values(pricingData.realRates).reduce((sum, cost) => sum + (cost || 0), 0);
    const dealerTotal = Object.values(pricingData.dealerRates).reduce((sum, cost) => sum + (cost || 0), 0);
    
    pricingData.realRates.totalRealCost = realTotal;
    pricingData.dealerRates.totalDealerCost = dealerTotal;
    
    const newPricingRecord = new DealerPricingModel(pricingData);
    
    try {
        await newPricingRecord.save();
        res.status(201).json(newPricingRecord);
    } catch (error) {
        res.status(409).json({ message: error.message });
    }
}

// Update dealer pricing (restricted for dealers)
export const updateDealerPricing = async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    const { userRole } = req.query; // 'admin' or 'dealer'
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).send('No pricing record with that id');
    }
    
    try {
        const existingRecord = await DealerPricingModel.findById(id);
        
        if (!existingRecord) {
            return res.status(404).json({ message: 'Pricing record not found' });
        }
        
        // Restrict dealer modifications
        if (userRole === 'dealer') {
            // Dealers can only modify their rates, not real rates or dates
            const allowedFields = ['dealerRates', 'status'];
            const filteredUpdate = {};
            
            allowedFields.forEach(field => {
                if (updateData[field]) {
                    filteredUpdate[field] = updateData[field];
                }
            });
            
            // Prevent date modifications
            delete filteredUpdate.dates;
            delete filteredUpdate.realRates;
            
            updateData = filteredUpdate;
        }
        
        // Calculate totals if rates are updated
        if (updateData.dealerRates) {
            const dealerTotal = Object.values(updateData.dealerRates).reduce((sum, cost) => sum + (cost || 0), 0);
            updateData.dealerRates.totalDealerCost = dealerTotal;
        }
        
        updateData.dates = { ...existingRecord.dates, lastModified: new Date() };
        
        const updatedRecord = await DealerPricingModel.findByIdAndUpdate(
            id, 
            updateData, 
            { new: true, runValidators: true }
        );
        
        res.json(updatedRecord);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Get single pricing record
export const getDealerPricing = async (req, res) => {
    const { id } = req.params;
    const { userRole } = req.query;
    
    try {
        const pricingRecord = await DealerPricingModel.findById(id);
        
        if (!pricingRecord) {
            return res.status(404).json({ message: 'Pricing record not found' });
        }
        
        // Hide real rates from dealers if not permitted
        if (userRole === 'dealer' && !pricingRecord.permissions.dealerCanViewRealRates) {
            const sanitizedRecord = pricingRecord.toObject();
            delete sanitizedRecord.realRates;
            return res.status(200).json(sanitizedRecord);
        }
        
        res.status(200).json(pricingRecord);
    } catch (error) {
        res.status(409).json({ message: error.message });
    }
}

// Delete pricing record (admin only)
export const deleteDealerPricing = async (req, res) => {
    const { id } = req.params;
    const { userRole } = req.query;
    
    if (userRole !== 'admin') {
        return res.status(403).json({ message: 'Only admins can delete pricing records' });
    }
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).send('No pricing record with that id');
    }
    
    try {
        await DealerPricingModel.findByIdAndRemove(id);
        res.json({ message: 'Pricing record deleted successfully' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Get profit analysis
export const getProfitAnalysis = async (req, res) => {
    const { dealerId, startDate, endDate } = req.query;
    
    try {
        let query = {};
        
        if (dealerId) query.dealerId = dealerId;
        if (startDate && endDate) {
            query.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }
        
        const records = await DealerPricingModel.find(query);
        
        const analysis = {
            totalRecords: records.length,
            totalRealCost: records.reduce((sum, record) => sum + record.realRates.totalRealCost, 0),
            totalDealerCost: records.reduce((sum, record) => sum + record.dealerRates.totalDealerCost, 0),
            totalProfit: records.reduce((sum, record) => sum + record.profitMargin.amount, 0),
            averageProfitPercentage: records.length > 0 ? 
                records.reduce((sum, record) => sum + record.profitMargin.percentage, 0) / records.length : 0,
            statusBreakdown: {}
        };
        
        // Status breakdown
        records.forEach(record => {
            analysis.statusBreakdown[record.status] = 
                (analysis.statusBreakdown[record.status] || 0) + 1;
        });
        
        res.status(200).json(analysis);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}
