import React from 'react';
import { Box, Typography, Button, TextField, Paper, InputAdornment, CircularProgress } from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { Add as AddIcon, Search as SearchIcon } from '@mui/icons-material';

const TablePageLayout = ({
  title,
  rows,
  columns,
  onAdd,
  loading,
  searchTerm,
  onSearchChange,
  children, // For custom filters
}) => {
  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.dark' }}>
          {title}
        </Typography>
        {onAdd && (
          <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={onAdd}>
            Add New
          </Button>
        )}
      </Box>

      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            sx={{ flexGrow: 1, minWidth: '250px' }}
            variant="outlined"
            size="small"
            placeholder={`Search...`}
            value={searchTerm}
            onChange={onSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
          {children}
        </Box>
      </Paper>

      <Paper elevation={3} sx={{ height: '65vh', width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          slots={{
            toolbar: GridToolbar,
            loadingOverlay: () => (
              <Box sx={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255, 255, 255, 0.7)' }}>
                <CircularProgress />
              </Box>
            ),
          }}
          slotProps={{
            toolbar: {
              showQuickFilter: true,
              quickFilterProps: { debounceMs: 500 },
            },
          }}
          initialState={{
            pagination: { paginationModel: { pageSize: 10 } },
          }}
          pageSizeOptions={[10, 25, 50]}
          disableRowSelectionOnClick
          sx={{
            border: 0,
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
              fontSize: '1rem',
            },
            '& .MuiDataGrid-virtualScroller': {
              backgroundColor: '#f9f9f9',
            },
            '& .MuiDataGrid-footerContainer': {
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
            },
            '& .MuiDataGrid-toolbarContainer .MuiButton-root': {
              color: 'primary.main',
            },
          }}
        />
      </Paper>
    </Box>
  );
};

export default TablePageLayout; 