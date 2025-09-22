import React, { useState, useEffect } from 'react';
import { 
    Container, 
    Grid, 
    Paper, 
    Typography, 
    TextField, 
    Button, 
    Chip,
    Divider
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import SaveIcon from '@material-ui/icons/Save';
import VisibilityIcon from '@material-ui/icons/Visibility';
import VisibilityOffIcon from '@material-ui/icons/VisibilityOff';
import TrendingUpIcon from '@material-ui/icons/TrendingUp';
import axios from 'axios';

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh'
    },
    header: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: theme.spacing(3),
        borderRadius: '12px',
        marginBottom: theme.spacing(3)
    },
    card: {
        marginBottom: theme.spacing(2),
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
    },
    realRatesCard: {
        backgroundColor: '#e8f5e8',
        border: '2px solid #4caf50'
    },
    dealerRatesCard: {
        backgroundColor: '#fff3e0',
        border: '2px solid #ff9800'
    },
    profitCard: {
        backgroundColor: '#f3e5f5',
        border: '2px solid #9c27b0'
    },
    readOnlyField: {
        backgroundColor: '#f5f5f5',
        '& .MuiInputBase-input': {
            color: '#666'
        }
    },
    profitPositive: {
        color: '#4caf50',
        fontWeight: 'bold'
    },
    profitNegative: {
        color: '#f44336',
        fontWeight: 'bold'
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: theme.spacing(2),
        display: 'flex',
        alignItems: 'center',
        gap: theme.spacing(1)
    },
    dateField: {
        backgroundColor: '#ffebee',
        '& .MuiInputBase-input': {
            color: '#d32f2f'
        }
    }
}));

const SolarDealerPricing = ({ userRole = 'admin' }) => {
    const classes = useStyles();
    const [pricingData, setPricingData] = useState({
        dealerId: '',
        dealerName: '',
        solarInstallationId: '',
        realRates: {
            panelCost: 0,
            inverterCost: 0,
            batteryCost: 0,
            installationCost: 0,
            maintenanceCost: 0,
            totalRealCost: 0
        },
        dealerRates: {
            panelCost: 0,
            inverterCost: 0,
            batteryCost: 0,
            installationCost: 0,
            maintenanceCost: 0,
            totalDealerCost: 0
        },
        installationDetails: {
            panelWattage: 0,
            numberOfPanels: 0,
            inverterCapacity: 0,
            batteryCapacity: 0,
            estimatedGeneration: ''
        },
        customerInfo: {
            name: '',
            address: '',
            phone: '',
            email: ''
        },
        dates: {
            quotationDate: new Date().toISOString().split('T')[0],
            installationDate: '',
            warrantyEndDate: ''
        },
        status: 'Quoted'
    });

    const [showRealRates, setShowRealRates] = useState(userRole === 'admin');
    const [profitAnalysis, setProfitAnalysis] = useState({
        amount: 0,
        percentage: 0
    });

    // Calculate totals and profit when rates change
    useEffect(() => {
        const realTotal = Object.values(pricingData.realRates)
            .filter(val => typeof val === 'number')
            .reduce((sum, cost) => sum + cost, 0);
        
        const dealerTotal = Object.values(pricingData.dealerRates)
            .filter(val => typeof val === 'number')
            .reduce((sum, cost) => sum + cost, 0);

        setPricingData(prev => ({
            ...prev,
            realRates: { ...prev.realRates, totalRealCost: realTotal },
            dealerRates: { ...prev.dealerRates, totalDealerCost: dealerTotal }
        }));

        // Calculate profit
        const profitAmount = dealerTotal - realTotal;
        const profitPercentage = realTotal > 0 ? (profitAmount / realTotal) * 100 : 0;
        
        setProfitAnalysis({
            amount: profitAmount,
            percentage: Math.round(profitPercentage * 100) / 100
        });
    }, [pricingData.realRates, pricingData.dealerRates]);

    const handleInputChange = (section, field, value) => {
        setPricingData(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [field]: section.includes('Cost') || section.includes('Rates') ? 
                    parseFloat(value) || 0 : value
            }
        }));
    };

    const handleSave = async () => {
        try {
            const response = await axios.post(`${process.env.REACT_APP_API}/dealer-pricing`, {
                ...pricingData,
                creator: 'admin' // Replace with actual user ID
            });
            
            alert('Solar installation pricing saved successfully!');
            console.log('Saved:', response.data);
        } catch (error) {
            console.error('Error saving pricing:', error);
            alert('Error saving pricing data');
        }
    };

    const isFieldReadOnly = (fieldType) => {
        if (userRole === 'dealer') {
            return fieldType === 'realRates' || fieldType === 'dates';
        }
        return fieldType === 'dates' && fieldType !== 'quotationDate';
    };

    return (
        <div className={classes.root}>
            {/* Header */}
            <Paper className={classes.header} style={{ textAlign: "center" }}>
  <Typography variant="h4" gutterBottom>
    Solar Installation - Dealer Pricing Management
  </Typography>
  <Typography variant="subtitle1">
    Manage real rates vs dealer rates for solar installations
  </Typography>
</Paper>


            <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 20px' }}>
                <Grid container spacing={3}>
                    {/* Customer Information */}
                    <Grid item xs={12} md={6}>
                        <Paper className={classes.card} style={{ padding: '20px' }}>
                            <div>
                                <Typography className={classes.sectionTitle} variant="h6">
                                    Customer Information
                                </Typography>
                                <Grid container spacing={2}>
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Customer Name"
                                            value={pricingData.customerInfo.name}
                                            onChange={(e) => handleInputChange('customerInfo', 'name', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Address"
                                            multiline
                                            rows={2}
                                            value={pricingData.customerInfo.address}
                                            onChange={(e) => handleInputChange('customerInfo', 'address', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Phone"
                                            value={pricingData.customerInfo.phone}
                                            onChange={(e) => handleInputChange('customerInfo', 'phone', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Email"
                                            value={pricingData.customerInfo.email}
                                            onChange={(e) => handleInputChange('customerInfo', 'email', e.target.value)}
                                        />
                                    </Grid>
                                </Grid>
                            </div>
                        </Paper>
                    </Grid>

                    {/* Installation Details */}
                    <Grid item xs={12} md={6}>
                        <Paper className={classes.card} style={{ padding: '20px' }}>
                            <div>
                                <Typography className={classes.sectionTitle} variant="h6">
                                    Solar Installation Details
                                </Typography>
                                <Grid container spacing={2}>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Panel Wattage (W)"
                                            type="number"
                                            value={pricingData.installationDetails.panelWattage}
                                            onChange={(e) => handleInputChange('installationDetails', 'panelWattage', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Number of Panels"
                                            type="number"
                                            value={pricingData.installationDetails.numberOfPanels}
                                            onChange={(e) => handleInputChange('installationDetails', 'numberOfPanels', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Inverter Capacity (kW)"
                                            type="number"
                                            value={pricingData.installationDetails.inverterCapacity}
                                            onChange={(e) => handleInputChange('installationDetails', 'inverterCapacity', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <TextField
                                            fullWidth
                                            label="Battery Capacity (kWh)"
                                            type="number"
                                            value={pricingData.installationDetails.batteryCapacity}
                                            onChange={(e) => handleInputChange('installationDetails', 'batteryCapacity', e.target.value)}
                                        />
                                    </Grid>
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Estimated Generation (kWh/month)"
                                            value={pricingData.installationDetails.estimatedGeneration}
                                            onChange={(e) => handleInputChange('installationDetails', 'estimatedGeneration', e.target.value)}
                                        />
                                    </Grid>
                                </Grid>
                            </div>
                        </Paper>
                    </Grid>

                    {/* Dates Section */}
                    <Grid item xs={12}>
                        <Paper className={classes.card} style={{ padding: '20px' }}>
                            <div>
                                <Typography className={classes.sectionTitle} variant="h6">
                                    Important Dates (Non-Modifiable by Dealers)
                                </Typography>
                                <div style={{ backgroundColor: '#fff3cd', border: '1px solid #ffeaa7', padding: '12px', borderRadius: '4px', marginBottom: '16px', color: '#856404' }}>
                                    ⚠️ These dates cannot be modified by dealers once set
                                </div>
                                <Grid container spacing={2}>
                                    <Grid item xs={4}>
                                        <TextField
                                            fullWidth
                                            label="Quotation Date"
                                            type="date"
                                            value={pricingData.dates.quotationDate}
                                            onChange={(e) => handleInputChange('dates', 'quotationDate', e.target.value)}
                                            InputLabelProps={{ shrink: true }}
                                            className={classes.dateField}
                                            disabled={userRole === 'dealer'}
                                        />
                                    </Grid>
                                    <Grid item xs={4}>
                                        <TextField
                                            fullWidth
                                            label="Installation Date"
                                            type="date"
                                            value={pricingData.dates.installationDate}
                                            onChange={(e) => handleInputChange('dates', 'installationDate', e.target.value)}
                                            InputLabelProps={{ shrink: true }}
                                            className={classes.dateField}
                                            disabled={userRole === 'dealer'}
                                        />
                                    </Grid>
                                    <Grid item xs={4}>
                                        <TextField
                                            fullWidth
                                            label="Warranty End Date"
                                            type="date"
                                            value={pricingData.dates.warrantyEndDate}
                                            onChange={(e) => handleInputChange('dates', 'warrantyEndDate', e.target.value)}
                                            InputLabelProps={{ shrink: true }}
                                            className={classes.dateField}
                                            disabled={userRole === 'dealer'}
                                        />
                                    </Grid>
                                </Grid>
                            </div>
                        </Paper>
                    </Grid>

                    {/* Real Rates (Admin Only) */}
                    {(userRole === 'admin' || showRealRates) && (
                        <Grid item xs={12} md={6}>
                            <Paper className={`${classes.card} ${classes.realRatesCard}`} style={{ padding: '20px' }}>
                                <div>
                                    <Typography className={classes.sectionTitle} variant="h6" style={{ color: '#2e7d32' }}>
                                        Real Rates (Internal)
                                        {userRole === 'admin' && (
                                            <Button
                                                size="small"
                                                onClick={() => setShowRealRates(!showRealRates)}
                                                startIcon={showRealRates ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                            >
                                                {showRealRates ? 'Hide' : 'Show'}
                                            </Button>
                                        )}
                                    </Typography>
                                    <Grid container spacing={2}>
                                        {Object.entries(pricingData.realRates).map(([key, value]) => (
                                            key !== 'totalRealCost' && (
                                                <Grid item xs={6} key={key}>
                                                    <TextField
                                                        fullWidth
                                                        label={key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                                        type="number"
                                                        value={value}
                                                        onChange={(e) => handleInputChange('realRates', key, e.target.value)}
                                                        disabled={userRole === 'dealer'}
                                                        className={userRole === 'dealer' ? classes.readOnlyField : ''}
                                                        InputProps={{
                                                            startAdornment: '₹'
                                                        }}
                                                    />
                                                </Grid>
                                            )
                                        ))}
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Total Real Cost"
                                                value={`₹${pricingData.realRates.totalRealCost.toLocaleString()}`}
                                                disabled
                                                className={classes.readOnlyField}
                                            />
                                        </Grid>
                                    </Grid>
                                </div>
                            </Paper>
                        </Grid>
                    )}

                    {/* Dealer Rates */}
                    <Grid item xs={12} md={6}>
                        <Paper className={`${classes.card} ${classes.dealerRatesCard}`} style={{ padding: '20px' }}>
                            <div>
                                <Typography className={classes.sectionTitle} variant="h6" style={{ color: '#f57c00' }}>
                                    Dealer Rates (Customer Facing)
                                </Typography>
                                <Grid container spacing={2}>
                                    {Object.entries(pricingData.dealerRates).map(([key, value]) => (
                                        key !== 'totalDealerCost' && (
                                            <Grid item xs={6} key={key}>
                                                <TextField
                                                    fullWidth
                                                    label={key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                                    type="number"
                                                    value={value}
                                                    onChange={(e) => handleInputChange('dealerRates', key, e.target.value)}
                                                    InputProps={{
                                                        startAdornment: '₹'
                                                    }}
                                                />
                                            </Grid>
                                        )
                                    ))}
                                    <Grid item xs={12}>
                                        <TextField
                                            fullWidth
                                            label="Total Dealer Cost"
                                            value={`₹${pricingData.dealerRates.totalDealerCost.toLocaleString()}`}
                                            disabled
                                            className={classes.readOnlyField}
                                        />
                                    </Grid>
                                </Grid>
                            </div>
                        </Paper>
                    </Grid>

                    {/* Profit Analysis */}
                    {userRole === 'admin' && (
                        <Grid item xs={12}>
                            <Paper className={`${classes.card} ${classes.profitCard}`} style={{ padding: '20px' }}>
                                <div>
                                    <Typography className={classes.sectionTitle} variant="h6" style={{ color: '#7b1fa2' }}>
                                        <TrendingUpIcon />
                                        Profit Analysis
                                    </Typography>
                                    <Grid container spacing={3} alignItems="center">
                                        <Grid item xs={4}>
                                            <div style={{ textAlign: 'center' }}>
                                                <Typography variant="h4" className={profitAnalysis.amount >= 0 ? classes.profitPositive : classes.profitNegative}>
                                                    ₹{profitAnalysis.amount.toLocaleString()}
                                                </Typography>
                                                <Typography variant="body2" color="textSecondary">
                                                    Profit Amount
                                                </Typography>
                                            </div>
                                        </Grid>
                                        <Grid item xs={4}>
                                            <div style={{ textAlign: 'center' }}>
                                                <Typography variant="h4" className={profitAnalysis.percentage >= 0 ? classes.profitPositive : classes.profitNegative}>
                                                    {profitAnalysis.percentage}%
                                                </Typography>
                                                <Typography variant="body2" color="textSecondary">
                                                    Profit Margin
                                                </Typography>
                                            </div>
                                        </Grid>
                                        <Grid item xs={4}>
                                            <div style={{ textAlign: 'center' }}>
                                                <Chip 
                                                    label={pricingData.status}
                                                    color={pricingData.status === 'Completed' ? 'primary' : 'default'}
                                                    variant="outlined"
                                                />
                                                <Typography variant="body2" color="textSecondary" style={{ marginTop: '8px' }}>
                                                    Status
                                                </Typography>
                                            </div>
                                        </Grid>
                                    </Grid>
                                </div>
                            </Paper>
                        </Grid>
                    )}

                    {/* Save Button */}
                    <Grid item xs={12}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
                            <Button
                                variant="contained"
                                color="primary"
                                size="large"
                                startIcon={<SaveIcon />}
                                onClick={handleSave}
                                style={{
                                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                    padding: '12px 48px',
                                    borderRadius: '25px'
                                }}
                            >
                                Save Solar Installation Pricing
                            </Button>
                        </div>
                    </Grid>
                </Grid>
            </div>
        </div>
    );
};

export default SolarDealerPricing;
