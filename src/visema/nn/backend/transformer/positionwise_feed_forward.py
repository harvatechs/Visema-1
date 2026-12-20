# SPDX-License-Identifier: Apache-2.0
# Adapted from ESPnet (Copyright ESPnet Developers; Shinji Watanabe et al.)
# and Auto-AVSR (mpc001/auto_avsr) for Visema-1; see NOTICE for full attribution.
# Modified for Visema-1 to use package-local imports.
#!/usr/bin/env python3
# -*- coding: utf-8 -*-


"""Positionwise feed forward layer definition."""

import torch


class PositionwiseFeedForward(torch.nn.Module):
    """Positionwise feed forward layer.

    :param int idim: input dimenstion
    :param int hidden_units: number of hidden units
    :param float dropout_rate: dropout rate

    """

    def __init__(self, idim, hidden_units, dropout_rate):
        """Construct an PositionwiseFeedForward object."""
        super(PositionwiseFeedForward, self).__init__()
        self.w_1 = torch.nn.Linear(idim, hidden_units)
        self.w_2 = torch.nn.Linear(hidden_units, idim)
        self.dropout = torch.nn.Dropout(dropout_rate)

    def forward(self, x):
        """Forward funciton."""
        return self.w_2(self.dropout(torch.relu(self.w_1(x))))
